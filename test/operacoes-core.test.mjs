import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { aplicarOperacoes, lerPedidoDeOperacoes } from '../motor-core/lib/operacoes-de-arquivo.mjs'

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
