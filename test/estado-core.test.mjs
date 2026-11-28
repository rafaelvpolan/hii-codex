import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dirDaExecucao, fixarAtual, idAtual, novaExecucao, salvarExecucao, lerExecucao, salvarPlano, lerPlano } from '../motor-core/lib/estado.mjs'

test('estado e revisão persistem e recusam identificadores que saem da pasta', () => {
 const anterior=process.env.MOTOR_HOME, casa=mkdtempSync(join(tmpdir(),'hii-estado-')), raiz=join(casa,'repo')
 process.env.MOTOR_HOME=join(casa,'estado')
 try {
  assert.throws(()=>dirDaExecucao(raiz,'../../fora'),/inválido/)
  assert.throws(()=>fixarAtual(raiz,'../fora'),/inválido/)
  const dir=dirDaExecucao(raiz,'20261128-120000'), estado=novaExecucao({id:'20261128-120000',repoRaiz:raiz,objetivo:'teste'})
  salvarExecucao(dir,estado); fixarAtual(raiz,estado.id); assert.equal(idAtual(raiz),estado.id); assert.equal(lerExecucao(raiz).estado.objetivo,'teste')
  const plano=salvarPlano(dir,{objetivo:'teste'},1); assert.equal(lerPlano(dir,1).hash,plano.hash)
  assert.throws(()=>salvarPlano(dir,{},'../../fora'),/inválida/)
 } finally { if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior }
})
