import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { aplicarOperacoes, lerPedidoDeOperacoes, moverSemSobrescrever } from '../motor-core/lib/operacoes-de-arquivo.mjs'

test('aplica apenas operações declaradas e não sobrescreve arquivo existente', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ops-')); writeFileSync(join(d,'a'),'a'); writeFileSync(join(d,'b'),'b')
 const rejeitada=aplicarOperacoes(d,['a','b'],[{tipo:'apagar',caminho:'a'},{tipo:'mover',de:'b',para:'a'}])
 assert.ok(rejeitada.recusas.length); assert.equal(readFileSync(join(d,'a'),'utf8'),'a'); assert.equal(readFileSync(join(d,'b'),'utf8'),'b')
 const aplicada=aplicarOperacoes(d,['a','novo'],[{tipo:'mover',de:'a',para:'novo'}]); assert.equal(aplicada.recusas.length,0); assert.equal(readFileSync(join(d,'novo'),'utf8'),'a'); assert.equal(existsSync(join(d,'a')),false)
})
test('nega travessia e symlinks mesmo quando constam do conjunto previsto', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ops-')), externo=mkdtempSync(join(tmpdir(),'hii-externo-'))
 writeFileSync(join(externo,'x'),'seguro'); symlinkSync(externo,join(d,'atalho'))
 assert.ok(aplicarOperacoes(d,['atalho'],[{tipo:'apagar',caminho:'atalho/x'}]).recusas.length)
 assert.ok(aplicarOperacoes(d,['../'],[{tipo:'apagar',caminho:'../x'}]).recusas.length)
 assert.equal(readFileSync(join(externo,'x'),'utf8'),'seguro')
 assert.equal(lerPedidoDeOperacoes('citação OPERACOES_DE_ARQUIVO no texto').pedido,false)
})

test('reverte exclusão anterior se operação seguinte falha', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-operacoes-reversao-'))
 try {
  writeFileSync(join(d,'primeiro'),'conteudo'); writeFileSync(join(d,'segundo'),'outro'); writeFileSync(join(d,'obstaculo'),'arquivo')
  const r=aplicarOperacoes(d,['primeiro','segundo','obstaculo'],[{tipo:'apagar',caminho:'primeiro'},{tipo:'mover',de:'segundo',para:'obstaculo/destino'}])
  assert.equal(r.aplicadas.length,0); assert.match(r.recusas[0],/revertidas/)
  assert.equal(readFileSync(join(d,'primeiro'),'utf8'),'conteudo'); assert.equal(readFileSync(join(d,'segundo'),'utf8'),'outro')
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('movimentação recusa destino já criado e preserva ambos os arquivos', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-sem-sobrescrever-'))
 try {
  const origem=join(d,'origem'), destino=join(d,'destino')
  writeFileSync(origem,'original'); writeFileSync(destino,'terceiro')
  assert.throws(() => moverSemSobrescrever(origem,destino), e => e.code === 'EEXIST')
  assert.equal(readFileSync(origem,'utf8'),'original'); assert.equal(readFileSync(destino,'utf8'),'terceiro')
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('E-242: apenas pedido próprio no fim pode instruir operações de arquivo',()=>{
 const json='{"operacoes":[{"tipo":"apagar","caminho":"a.mjs"}]}'
 assert.equal(lerPedidoDeOperacoes('a marca OPERACOES_DE_ARQUIVO aparece nesta frase').pedido,false)
 assert.equal(lerPedidoDeOperacoes('OPERACOES_DE_ARQUIVO\n'+json).operacoes[0].tipo,'apagar')
 assert.equal(lerPedidoDeOperacoes('**OPERACOES_DE_ARQUIVO:**\n```json\n'+json+'\n```').operacoes[0].tipo,'apagar')
 assert.equal(lerPedidoDeOperacoes('```text\nOPERACOES_DE_ARQUIVO\n'+json+'\n```').pedido,false)
 assert.equal(lerPedidoDeOperacoes('> OPERACOES_DE_ARQUIVO\n'+json).pedido,false)
 assert.equal(lerPedidoDeOperacoes('    OPERACOES_DE_ARQUIVO\n'+json).pedido,false)
 assert.ok(lerPedidoDeOperacoes('OPERACOES_DE_ARQUIVO\nexemplo posterior: '+json).erro)
 assert.ok(lerPedidoDeOperacoes('OPERACOES_DE_ARQUIVO\n'+json+'\ntexto posterior').erro)
})
