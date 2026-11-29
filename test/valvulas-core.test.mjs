import test from 'node:test'
import assert from 'node:assert/strict'
import { separarAmbiente, registrarValvulas, registrarVariaveisDoAval, valvulasDoCertificado } from '../motor-core/lib/valvulas.mjs'

test('E-059: ambiente do Codex, dispensa aberta e opção desconhecida são classificados', () => {
  const { valvulas, ambiente } = separarAmbiente({ MOTOR_HOME: '/repo', CODEX_BIN: '/bin/codex', MOTOR_SEM_VERMELHO: '1', MOTOR_SEM_CADEIA: '0', MOTOR_NOVO: 'sim', MOTOR_PARALELO_ESCRITA: '1', PATH: '/bin' })
  assert.deepEqual(valvulas, { MOTOR_SEM_VERMELHO: '1', MOTOR_NOVO: 'sim', MOTOR_PARALELO_ESCRITA: '1' })
  assert.deepEqual(ambiente, { MOTOR_HOME: '/repo', CODEX_BIN: '/bin/codex', MOTOR_SEM_CADEIA: '0' })
})
test('E-096: válvula usada apenas numa etapa permanece no certificado sem duplicação', () => {
  const estado = {}
  const contexto = { comando: 'feito', microtask: 'm1' }
  assert.equal(registrarValvulas(estado, contexto, { MOTOR_SEM_VERMELHO: '1' }).length, 1)
  assert.equal(registrarValvulas(estado, contexto, { MOTOR_SEM_VERMELHO: '1' }).length, 0)
  registrarValvulas(estado, { ...contexto, microtask: 'm2' }, { MOTOR_SEM_VERMELHO: '2' })
  const certificado = valvulasDoCertificado(estado, {})
  assert.equal(certificado.valvulas.MOTOR_SEM_VERMELHO, '2')
  assert.equal(certificado.usadas.length, 2)
  assert.equal(valvulasDoCertificado(estado, { MOTOR_SEM_VERMELHO: '3' }).valvulas.MOTOR_SEM_VERMELHO, '3')
})
test('valores sensíveis nomeados não são persistidos em válvulas ou aval', () => {
  const estado = {}
  registrarValvulas(estado, { comando: 'feito' }, { MOTOR_API_KEY: 'valor-privado' })
  registrarVariaveisDoAval(estado, 'humano', { MOTOR_SECRET: 'outro-valor-privado' })
  assert.doesNotMatch(JSON.stringify(estado), /valor-privado/)
  assert.equal(estado.valvulasUsadas[0].valor, '[REDACTED]')
})
