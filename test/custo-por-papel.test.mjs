import { test } from 'node:test'
import assert from 'node:assert/strict'
import { custoPorPapel, linhaDoCustoPorPapel } from '../motor-core/lib/custo-por-papel.mjs'

test('qualquer custo desconhecido invalida o total mesmo com condutora medida', () => {
 const c = custoPorPapel({ agentes: [{ microtask: 'implementar', custoUsd: null }, { microtask: 'zambot-1', custoUsd: 2 }] }, { orquestradora: { medido: true, custoUsd: 1 } })
 assert.equal(c.escrever.usd, null)
 assert.equal(c.revisar.usd, 2)
 assert.equal(c.total.agentesUsd, null)
 assert.equal(c.total.usd, null)
 assert.match(linhaDoCustoPorPapel(c), /total NAO medido/)
})
test('custos conhecidos podem ser somados e valores inválidos permanecem desconhecidos', () => {
 const c = custoPorPapel({ agentes: [{ custoUsd: 2 }] }, { orquestradora: { medido: true, custoUsd: 1 } })
 assert.equal(c.total.usd, 3)
 for (const valor of [-1, Infinity, NaN]) assert.equal(custoPorPapel({ agentes: [{ custoUsd: valor }] }).total.agentesUsd, null)
})

test('soma que excede limite numérico não se apresenta como custo válido', () => {
 const c=custoPorPapel({agentes:[{microtask:'a',custoUsd:Number.MAX_VALUE},{microtask:'zambot-1',custoUsd:Number.MAX_VALUE}]},{orquestradora:{medido:true,custoUsd:0}})
 assert.equal(c.total.agentesUsd,null);assert.equal(c.total.usd,null);assert.match(linhaDoCustoPorPapel(c),/total NAO medido/)
})
