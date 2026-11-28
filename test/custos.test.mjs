import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularCusto, somarCustos } from '../lib/custos.mjs'
test('entrada em cache não é contada duas vezes', () => {
  assert.equal(calcularCusto({input_tokens: 1000000, cached_input_tokens: 500000, output_tokens: 1000000}, {entrada: 2, cache: 1, saida: 4}), 5.5)
})
test('preço ou uso desconhecido não vira zero', () => {
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 0, output_tokens: 1}, null), null)
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 2, output_tokens: 1}, {entrada: 2, cache: 1, saida: 4}), null)
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 0, output_tokens: 1, cache_write_input_tokens: 1}, {entrada: 2, cache: 1, saida: 4}), null)
  assert.equal(somarCustos([1, null]), null)
  assert.equal(somarCustos([0.1, 0.2]), 0.1 + 0.2)
})
