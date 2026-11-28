import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparar } from '../arena/codex/comparar.mjs'
const base = { caso:'simples-1', base:'abc', pedidoHash:'p', modelo:'m', configHash:'c', isolamento:'validado', tempoMs:10, custoUsd:null, gate:{executado:true, passou:true, comandoHash:'g'}, juiz:{cego:true,inteligencia:8,qualidade:9} }
test('aceita par com custo desconhecido sem inventar zero', () => {
 const r = comparar({...base,competidor:'hii-codex'}, {...base,competidor:'codex-puro'})
 assert.equal(r.valido,true); assert.equal(r.custoUsd.hii,null)
})
test('recusa base diferente, isolamento não validado e gate diferente', () => {
 const r = comparar({...base,competidor:'hii-codex'}, {...base,competidor:'codex-puro',base:'outra',isolamento:'ausente',gate:{executado:true,comandoHash:'outro'}})
 assert.equal(r.valido,false); assert.ok(r.problemas.length >= 3)
})
