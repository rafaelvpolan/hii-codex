import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { abrirProgresso, lerProgresso } from '../motor-core/lib/progresso.mjs'

test('despachos paralelos com o mesmo rótulo mantêm registros independentes', () => {
 const casa = mkdtempSync(join(tmpdir(), 'hii-progresso-'))
 const anterior = process.env.MOTOR_HOME
 process.env.MOTOR_HOME = casa
 try {
  const req = { raiz: '/repo', rotulo: 'revisao', nome: 'Revisor', area: 'codigo' }
  const a = abrirProgresso(req), b = abrirProgresso(req)
  a.marcar('primeiro', { ferramentas: 1, turnos: 1 })
  b.marcar('segundo', { ferramentas: 2, turnos: 1 })
  assert.deepEqual(lerProgresso('/repo').map(x => x.evento).sort(), ['primeiro', 'segundo'])
  assert.ok(lerProgresso('/repo').every(x => x.doCwd))
  a.fechar()
  assert.deepEqual(lerProgresso('/repo').map(x => x.evento), ['segundo'])
  b.fechar()
  assert.deepEqual(lerProgresso('/repo'), [])
 } finally {
  if (anterior === undefined) delete process.env.MOTOR_HOME
  else process.env.MOTOR_HOME = anterior
  rmSync(casa, { recursive: true, force: true })
 }
})
