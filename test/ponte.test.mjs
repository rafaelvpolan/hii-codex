import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import net from 'node:net'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import { criarPonte } from '../arena/codex/ponte.mjs'
import { criarEncaminhador } from '../arena/codex/ponte-local.mjs'

test('ponte aceita somente destino explicitamente autorizado', async () => {
 const destino=net.createServer(s=>s.pipe(s)); destino.listen(0,'127.0.0.1'); await once(destino,'listening')
 const porta=destino.address().port, socketPath=join(mkdtempSync(join(tmpdir(),'ponte-')),'s')
 const ponte=criarPonte({socketPath,destinos:[`127.0.0.1:${porta}`]}); await once(ponte,'listening')
 try {
  const negado=net.connect(socketPath); await once(negado,'connect'); negado.write('CONNECT github.com:443 HTTP/1.1\r\n\r\n'); const [rejeicao]=await once(negado,'data'); assert.match(String(rejeicao),/403 Forbidden/); negado.destroy()
  const ok=net.connect(socketPath); await once(ok,'connect'); ok.write(`CONNECT 127.0.0.1:${porta} HTTP/1.1\r\n\r\n`); const [cabecalho]=await once(ok,'data'); assert.match(String(cabecalho),/200 Connection Established/); ok.write('ola'); const [resposta]=await once(ok,'data'); assert.equal(String(resposta),'ola'); ok.destroy()
 } finally { ponte.close(); destino.close() }
})

test('namespace sem rota só chega ao alvo através da ponte', async t => {
 if (process.platform !== 'linux' || spawnSync('unshare',['-Urn','--map-root-user','true']).status !== 0) { t.skip('namespaces não disponíveis'); return }
 const destino=net.createServer(s=>s.pipe(s)); destino.listen(0,'127.0.0.1'); await once(destino,'listening')
 const porta=destino.address().port, socketPath=join(mkdtempSync(join(tmpdir(),'ponte-ns-')),'s')
 const ponte=criarPonte({socketPath,destinos:[`127.0.0.1:${porta}`]}); await once(ponte,'listening')
 const python = `import socket,subprocess,sys,json\nsubprocess.run(['/usr/sbin/ip','link','set','lo','up'],check=True)\np,porta=sys.argv[1],int(sys.argv[2])\ndef req(host):\n s=socket.socket(socket.AF_UNIX);s.connect(p);s.sendall(('CONNECT '+host+' HTTP/1.1\\r\\n\\r\\n').encode());r=s.recv(4096);s.close();return r.decode()\ntry:\n s=socket.create_connection(('127.0.0.1',porta),timeout=1);s.close();direto=True\nexcept OSError: direto=False\ntry:\n s=socket.create_connection(('1.1.1.1',443),timeout=1);s.close();internet=True\nexcept OSError: internet=False\nprint(json.dumps({'direto':direto,'internet':internet,'permitido':req('127.0.0.1:'+str(porta)),'negado':req('github.com:443')}))`
 try {
  const child=spawn('unshare',['-Urn','--map-root-user','python3','-c',python,socketPath,String(porta)]); let out='',err=''; child.stdout.on('data',b=>out+=b); child.stderr.on('data',b=>err+=b); const [code]=await once(child,'close')
  assert.equal(code,0,err); const v=JSON.parse(out); assert.equal(v.direto,false); assert.equal(v.internet,false); assert.match(v.permitido,/200 Connection Established/); assert.match(v.negado,/403 Forbidden/)
 } finally { ponte.close(); destino.close() }
})

test('encaminhador TCP local usa a mesma lista de destinos da ponte', async () => {
 const destino=net.createServer(s=>s.pipe(s)); destino.listen(0,'127.0.0.1'); await once(destino,'listening')
 const porta=destino.address().port, socketPath=join(mkdtempSync(join(tmpdir(),'ponte-local-')),'s')
 const ponte=criarPonte({socketPath,destinos:[`127.0.0.1:${porta}`]}); await once(ponte,'listening')
 const local=criarEncaminhador(socketPath); await once(local,'listening')
 try {
  const c=net.connect(local.address().port,'127.0.0.1'); await once(c,'connect'); c.write('CONNECT github.com:443 HTTP/1.1\r\n\r\n'); const [res]=await once(c,'data'); assert.match(String(res),/403 Forbidden/); c.destroy()
 } finally { local.close(); ponte.close(); destino.close() }
})
