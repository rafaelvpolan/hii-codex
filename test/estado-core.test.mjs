import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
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


test('trava exclui um segundo processo e permite aquisição após liberação',{timeout:10000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-trava-processos-'))
 const modulo=pathToFileURL(resolve('motor-core/lib/estado.mjs')).href
 const programa=`import {tomarTravaDoLaco,soltarTravaDoLaco} from ${JSON.stringify(modulo)};
 tomarTravaDoLaco(process.argv[1],'rodar');process.stdout.write('pronto\\n');
 process.stdin.once('data',()=>{soltarTravaDoLaco(process.argv[1]);process.exit(0)});`
 const primeiro=spawn(process.execPath,['--input-type=module','-e',programa,dir],{stdio:['pipe','pipe','pipe']})
 t.after(()=>{if(primeiro.exitCode===null) primeiro.kill('SIGKILL');rmSync(dir,{recursive:true,force:true})})
 const [saida]=await Promise.race([once(primeiro.stdout,'data'),once(primeiro,'exit').then(([codigo])=>{throw new Error(`primeiro processo terminou antes de adquirir: ${codigo}`)})]);assert.match(String(saida),/pronto/)
 const tentar=`import {tomarTravaDoLaco,soltarTravaDoLaco} from ${JSON.stringify(modulo)}; tomarTravaDoLaco(process.argv[1],'rodar'); soltarTravaDoLaco(process.argv[1]);`
 const bloqueado=spawnSync(process.execPath,['--input-type=module','-e',tentar,dir],{encoding:'utf8'})
 assert.notEqual(bloqueado.status,0);assert.match(bloqueado.stderr,/laco desta execucao esta rodando/)
 primeiro.stdin.write('solte');const [codigo]=await once(primeiro,'close');assert.equal(codigo,0)
 const liberado=spawnSync(process.execPath,['--input-type=module','-e',tentar,dir],{encoding:'utf8'})
 assert.equal(liberado.status,0,liberado.stderr)
})


test('leitura de estado recusa versão, identidade e checkout incompatíveis',t=>{
 const casa=mkdtempSync(join(tmpdir(),'hii-estado-invalido-'));t.after(()=>rmSync(casa,{recursive:true,force:true}))
 const anterior=process.env.MOTOR_HOME;process.env.MOTOR_HOME=join(casa,'motor')
 t.after(()=>{if(anterior===undefined)delete process.env.MOTOR_HOME;else process.env.MOTOR_HOME=anterior})
 const raiz=join(casa,'repo'),dir=dirDaExecucao(raiz,'exec1'),valido=novaExecucao({id:'exec1',repoRaiz:raiz,objetivo:'teste'})
 salvarExecucao(dir,valido)
 for(const outro of [{...valido,versao:null},{...valido,versao:'3'},{...valido,id:'outra'},{...valido,repoRaiz:join(casa,'outro')},{...valido,status:'APROVADO'}]) {
  writeFileSync(join(dir,'estado.json'),JSON.stringify(outro));assert.throws(()=>lerExecucao(raiz,'exec1'),/estado de execução inválido/)
 }
 writeFileSync(join(dir,'estado.json'),JSON.stringify({...valido,versao:4,status:'FUTURO'}));assert.throws(()=>lerExecucao(raiz,'exec1'),/motor mais novo/)
 writeFileSync(join(dir,'estado.json'),JSON.stringify({...valido,versao:2}));assert.equal(lerExecucao(raiz,'exec1').estado.migradoDe,2)
})
