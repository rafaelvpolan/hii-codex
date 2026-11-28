import { test } from 'node:test'
import assert from 'node:assert/strict'
import { piorVeredito, aplicarCobertura, consolidarLotes } from '../motor-core/lib/lotes.mjs'

test('ausência ou valor inválido não aprova e BLOCKED prevalece', () => {
 assert.equal(piorVeredito([]),'CONDITIONAL'); assert.equal(piorVeredito([{verdict:'INVALIDO'}]),'CONDITIONAL'); assert.equal(piorVeredito([{verdict:'INVALIDO'},{verdict:'BLOCKED'}]),'BLOCKED')
})
test('produção não vista impede aprovação, inclusive com classificação ausente', () => {
 const v={verdict:'APPROVED',reason:'ok'}
 assert.equal(aplicarCobertura(v,{naoVistos:['src/a.ts']}).verdict,'CONDITIONAL')
 assert.equal(aplicarCobertura(v,{naoVistos:['test/a.test.ts'],producaoNaoVista:[]}).verdict,'APPROVED')
})
test('consolidação preserva pior lote e perguntas', () => {
 const x=consolidarLotes([{verdict:'APPROVED',reason:'ok'},{verdict:'BLOCKED',reason:'quebra',criterio:'c-erro',questions:[{q:'qual?'}]}])
 assert.equal(x.verdict,'BLOCKED'); assert.match(x.reason,/quebra/); assert.equal(x.questions.length,1)
})
