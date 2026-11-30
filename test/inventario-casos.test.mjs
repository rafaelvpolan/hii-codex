import { test } from 'node:test'
import assert from 'node:assert/strict'
import { declaracoesDeTeste } from '../tools/inventariar-casos.mjs'

test('inventário identifica chamadas, IDs e possíveis dispensas sem contar comentários', () => {
 const id = n => `E-${n}`
 const casos = declaracoesDeTeste(`
 // test('${id(1)}: comentário', () => {})
 test('${id(2)} e ${id('002')}', () => {})
 it.skip('${id(3)}', () => {})
 test('${id(4)}', { skip: condicao }, () => {})
 test(nomeVariavel, () => {})
 t.test('${id(5)}', () => {})
 `)
 assert.equal(casos.length,4)
 assert.deepEqual(casos[0].ids,['E-2'])
 assert.equal(casos[1].skip,true)
 assert.equal(casos[2].skip,true)
 assert.equal(casos[3].titulo,'dinâmico ou ausente')
 assert.deepEqual(casos.map(c=>c.linha),[3,4,5,6])
})
