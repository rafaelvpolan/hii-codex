import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dirDaExecucao, fixarAtual, idAtual, novaExecucao, salvarExecucao, lerExecucao, salvarPlano, lerPlano, tomarTravaDoLaco, soltarTravaDoLaco, recusarComLacoVivo } from '../motor-core/lib/estado.mjs'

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


test('trava incompleta ou órfã não é removida automaticamente',t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-trava-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const arquivo=join(dir,'laco.trava')
 for(const conteudo of ['',JSON.stringify({pid:2147483647,comando:'rodar'})]){
  writeFileSync(arquivo,conteudo)
  assert.throws(()=>tomarTravaDoLaco(dir,'rodar'),/inválida ou sem processo vivo/)
  assert.throws(()=>recusarComLacoVivo(dir,'feito'),/inválida ou sem processo vivo/)
  assert.equal(readFileSync(arquivo,'utf8'),conteudo)
 }
 writeFileSync(arquivo,JSON.stringify({pid:process.pid,comando:'rodar'}))
 assert.throws(()=>tomarTravaDoLaco(dir,'rodar'),/laco desta execucao esta rodando/)
 soltarTravaDoLaco(dir);assert.equal(existsSync(arquivo),true)
 rmSync(arquivo);symlinkSync(join(dir,'ausente'),arquivo);assert.throws(()=>tomarTravaDoLaco(dir,'rodar'),/não é arquivo regular/);assert.throws(()=>recusarComLacoVivo(dir,'feito'),/não é arquivo regular/);rmSync(arquivo)
 tomarTravaDoLaco(dir,'rodar');assert.equal(existsSync(arquivo),true)
 recusarComLacoVivo(dir,'feito');soltarTravaDoLaco(dir);assert.equal(existsSync(arquivo),false)
})
