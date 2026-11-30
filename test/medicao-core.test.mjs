import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registroDoAgente, somaMedida, custoDaOrquestradora, custoDoRunDoWorkflow } from '../motor-core/lib/medicao.mjs'
import { resumirEquivalenteDeAgentes } from '../lib/custos.mjs'

test('registro conserva uso Codex e calcula equivalente sem atribuir cobrança', () => {
 const r = registroDoAgente({ especialista: 'revisor' }, { ok: true, sessionId: 'sessao-1', modeloSolicitado: 'gpt-6.1-sol', effortSolicitado: 'medium', custoUsd: 99, modelUsage: { x: { costUSD: 99 } }, usage: { input_tokens: 10, cached_input_tokens: 0, cache_write_input_tokens: 0, output_tokens: 3 } })
 assert.equal(r.custoUsd, null)
 assert.equal(r.effortSolicitado, 'medium')
 assert.equal(r.custoEquivalenteApi.valorUsd, '0.00005')
 assert.equal(resumirEquivalenteDeAgentes([r]).valorUsd, '0.00005')
 assert.equal(custoDaOrquestradora().custoUsd, null)
})
test('medição recusa dados incompletos e valores inválidos', () => {
 assert.equal(somaMedida([]), null)
 for (const valor of [null, -1, NaN, Infinity]) assert.equal(somaMedida([{ custoUsd: valor }]), null)
 assert.equal(somaMedida([{ custoUsd: 1 }, { custoUsd: 2 }]), 3)
 assert.equal(registroDoAgente({}, { modeloSolicitado: 'desconhecido', usage: {} }).custoEquivalenteApi, null)
 assert.equal(custoDoRunDoWorkflow('/repo', 'execucao').encontrado, false)
 assert.throws(() => custoDoRunDoWorkflow('/repo', '../outra'), /inválido/)
})
