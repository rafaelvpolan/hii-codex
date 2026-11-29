import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { promover, blocoDosAprendizados, chaveDoRepo, arquivoDosAprendizados } from '../motor-core/lib/aprendizados.mjs'

test('aprendizados ficam isolados por repositório e identidade divergente é recusada',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-aprendizados-')), a=join(d,'a'), b=join(d,'b');mkdirSync(a);mkdirSync(b)
 for(const cwd of [a,b])execFileSync('git',['init','-q'],{cwd})
 const anterior=process.env.MOTOR_HOME;process.env.MOTOR_HOME=join(d,'estado')
 try {
  await promover(a,{textos:['Valide o contrato antes de modificar a fila'],execucao:'teste',fonte:'auditor'})
  assert.match((await blocoDosAprendizados(a)).texto,/Valide o contrato/)
  assert.equal((await blocoDosAprendizados(b)).texto,'')
  const {chave}=await chaveDoRepo(a); writeFileSync(arquivoDosAprendizados(chave),JSON.stringify({versao:1,repo:'outro-repositorio',entradas:[]}))
  await assert.rejects(blocoDosAprendizados(a),/identidade do repositório não confere/)
 } finally {if(anterior===undefined)delete process.env.MOTOR_HOME;else process.env.MOTOR_HOME=anterior}
})
