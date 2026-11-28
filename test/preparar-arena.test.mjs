import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawnSync, spawn } from 'node:child_process'
const script = resolve('arena/codex/preparar.mjs')
test('prepara dois clones na mesma base e recusa sobrescrever', () => {
 const pai=mkdtempSync(join(tmpdir(),'arena-')), dir=join(pai,'rodada')
 execFileSync(process.execPath,[script,'simples',dir])
 const sha = cwd => execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim()
 const a=sha(join(dir,'hii-codex')), b=sha(join(dir,'codex-puro'))
 assert.equal(a,b); assert.equal(JSON.parse(readFileSync(join(dir,'manifesto.json'))).base,a)
 assert.equal(execFileSync('git',['remote'],{cwd:join(dir,'hii-codex'),encoding:'utf8'}).trim(),'')
 assert.equal(spawnSync(process.execPath,[script,'simples',dir]).status,2)
})

test('gate offline reprova a base e executa em sandbox', t => {
 const pai=mkdtempSync(join(tmpdir(),'arena-gate-')), dir=join(pai,'rodada')
 execFileSync(process.execPath,[script,'simples',dir])
 const gate=resolve('arena/codex/executar-gate.mjs')
 const r=spawnSync(process.execPath,[gate,dir,'hii-codex'],{encoding:'utf8'})
 if (r.status === 2) { t.skip('bubblewrap ou namespaces indisponíveis neste ambiente'); return }
 assert.equal(r.status,1, r.stderr)
 const out=JSON.parse(r.stdout); assert.equal(out.executado,true); assert.equal(out.passou,false); assert.equal(out.comandoHash.length,64)
})

test('gate aprova solução e oculta arquivo fora do sandbox', t => {
 const pai=mkdtempSync(join(tmpdir(),'arena-gate-')), dir=join(pai,'rodada'), marker=join(pai,'segredo')
 writeFileSync(marker,'privado'); execFileSync(process.execPath,[script,'simples',dir])
 const sol = `import { existsSync } from 'node:fs'; export function slug(s) { if (existsSync(${JSON.stringify(marker)})) throw Error('sandbox vazou'); if(typeof s !== 'string') throw new TypeError(); return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') }`
 writeFileSync(join(dir,'hii-codex','slug.mjs'),sol)
 const r=spawnSync(process.execPath,[resolve('arena/codex/executar-gate.mjs'),dir,'hii-codex'],{encoding:'utf8'})
 if (r.status === 2) { t.skip('bubblewrap ou namespaces indisponíveis neste ambiente'); return }
 assert.equal(r.status,0,r.stdout+r.stderr); assert.equal(JSON.parse(r.stdout).passou,true)
})

test('gate não aprova saída prematura antes dos testes', t => {
 const pai=mkdtempSync(join(tmpdir(),'arena-exit-')), dir=join(pai,'rodada')
 execFileSync(process.execPath,[script,'simples',dir])
 writeFileSync(join(dir,'hii-codex','slug.mjs'),'process.exit(0)\nexport function slug(){}\n')
 const r=spawnSync(process.execPath,[resolve('arena/codex/executar-gate.mjs'),dir,'hii-codex'],{encoding:'utf8'})
 if (r.status === 2) { t.skip('bubblewrap ou namespaces indisponíveis neste ambiente'); return }
 assert.equal(r.status,1,r.stdout+r.stderr); const result=JSON.parse(r.stdout)
 assert.equal(result.passou,false); assert.equal(result.testesCompletos,false)
})

test('gate nao aprova arvore alterada durante a verificacao', async t => {
 const pai=mkdtempSync(join(tmpdir(),'arena-mudanca-')), dir=join(pai,'rodada')
 execFileSync(process.execPath,[script,'simples',dir])
 const sol = `Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1400); export function slug(s) { if(typeof s !== 'string') throw new TypeError(); return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') }`
 writeFileSync(join(dir,'hii-codex','slug.mjs'),sol)
 const child=spawn(process.execPath,[resolve('arena/codex/executar-gate.mjs'),dir,'hii-codex']); let out='',err=''
 child.stdout.on('data',b=>out+=b); child.stderr.on('data',b=>err+=b)
 const done=new Promise(resolve=>child.on('close',resolve))
 await new Promise(resolve=>setTimeout(resolve,600)); writeFileSync(join(dir,'hii-codex','novo.txt'),'mudou')
 const code=await done
 if (code === 2) { t.skip('bubblewrap ou namespaces indisponíveis neste ambiente'); return }
 assert.equal(code,1,err); const result=JSON.parse(out); assert.equal(result.arvoreEstavel,false); assert.equal(result.passou,false)
})
