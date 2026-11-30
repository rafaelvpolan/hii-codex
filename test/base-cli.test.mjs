import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { baseParaOPayload } from '../motor-core/lib/base.mjs'
import { promptDoEspecialista } from '../motor-core/lib/harness.mjs'

const cli=resolve('bin/hii.mjs')
test('base registra nota e a mantém isolada entre repositórios', t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-base-cli-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const um=join(dir,'um'),dois=join(dir,'dois'),motor=join(dir,'motor')
 for(const raiz of [um,dois]) { mkdirSync(raiz); const r=spawnSync('git',['init','-q'],{cwd:raiz,encoding:'utf8'});assert.equal(r.status,0,r.stderr) }
 const env={...process.env,MOTOR_HOME:motor}
 const executar=(cwd,...args)=>spawnSync(process.execPath,[cli,'base',...args],{cwd,env,encoding:'utf8'})
 const escrita=executar(um,'nota','contrato','validar compatibilidade');assert.equal(escrita.status,0,escrita.stderr)
 const primeira=executar(um);assert.equal(primeira.status,0,primeira.stderr);assert.match(primeira.stdout,/validar compatibilidade/);assert.match(primeira.stdout,/ingestão automática.*não está integrada/)
 const segunda=executar(dois);assert.equal(segunda.status,0,segunda.stderr);assert.doesNotMatch(segunda.stdout,/validar compatibilidade/)
 assert.equal(executar(um,'--payload').status,2);assert.equal(executar(um,'nota','incompleta').status,2);assert.equal(executar(dir).status,2)
 const arquivo=escrita.stdout.trim().split('\n').at(-1);assert.match(readFileSync(arquivo,'utf8'),/validar compatibilidade/)
 if(process.platform!=='win32') assert.equal(statSync(arquivo).mode & 0o777,0o600)
})


test('base ignora linhas inválidas ou registros malformados sem perder notas válidas',t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-base-corrompida-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const repo=join(dir,'repo');mkdirSync(repo);assert.equal(spawnSync('git',['init','-q'],{cwd:repo}).status,0)
 const env={...process.env,MOTOR_HOME:join(dir,'motor')}
 const executar=(...args)=>spawnSync(process.execPath,[cli,'base',...args],{cwd:repo,env,encoding:'utf8'})
 const nota=executar('nota','chave','valor');assert.equal(nota.status,0,nota.stderr)
 const arquivo=nota.stdout.trim().split('\n').at(-1)
 appendFileSync(arquivo,['null','[]',JSON.stringify({tipo:'achado',criterio:'c-erro',reason:42}),'{invalido',''].join('\n'))
 const resultado=executar();assert.equal(resultado.status,0,resultado.stderr);assert.match(resultado.stdout,/valor/);assert.match(resultado.stdout,/4 registro\(s\) inválido\(s\) ignorado\(s\)/)
})


test('payload informa regras não interpretadas e registros inválidos', t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-base-payload-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const repo=join(dir,'repo'), motor=join(dir,'motor');mkdirSync(repo)
 const anterior=process.env.MOTOR_HOME;process.env.MOTOR_HOME=motor
 t.after(()=>{if(anterior===undefined) delete process.env.MOTOR_HOME;else process.env.MOTOR_HOME=anterior})
 const env={...process.env,MOTOR_HOME:motor};assert.equal(spawnSync('git',['init','-q'],{cwd:repo}).status,0)
 const nota=spawnSync(process.execPath,[cli,'base','nota','chave','valor'],{cwd:repo,env,encoding:'utf8'});assert.equal(nota.status,0,nota.stderr)
 appendFileSync(nota.stdout.trim().split('\n').at(-1),'null\n')
 writeFileSync(join(repo,'.codefox.yaml'),'global_rules: ["regra não lida"]\n')
 const resultado=baseParaOPayload(repo,['src/a.js'])
 assert.match(resultado.texto,/BASE INCOMPLETA/);assert.match(resultado.texto,/global_rules/);assert.match(resultado.texto,/1 registro/);assert.equal(resultado.avisos.length,2);assert.equal(resultado.citadas,0)
 const prompt=promptDoEspecialista({spec:{nome:'A',area:'codigo',instrucao:'edite',escopo:'escreve'},objetivo:'corrigir',microtask:{id:'m',titulo:'ajuste',instrucao:'faça',arquivos:['src/a.js']},criterios:[],base:resultado})
 assert.match(prompt,/AVISOS DA BASE/);assert.match(prompt,/global_rules/);assert.doesNotMatch(prompt,/\[object Object\]/)
})


test('nova nota sobrevive a última linha incompleta após interrupção',t=>{
 const dir=mkdtempSync(join(tmpdir(),'hii-base-interrompida-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const repo=join(dir,'repo');mkdirSync(repo);assert.equal(spawnSync('git',['init','-q'],{cwd:repo}).status,0)
 const env={...process.env,MOTOR_HOME:join(dir,'motor')}
 const executar=(...args)=>spawnSync(process.execPath,[cli,'base',...args],{cwd:repo,env,encoding:'utf8'})
 const primeira=executar('nota','antes','nota anterior');assert.equal(primeira.status,0,primeira.stderr)
 const arquivo=primeira.stdout.trim().split('\n').at(-1);appendFileSync(arquivo,'{interrompido')
 const segunda=executar('nota','depois','nota posterior');assert.equal(segunda.status,0,segunda.stderr)
 const relatorio=executar();assert.equal(relatorio.status,0,relatorio.stderr)
 assert.match(relatorio.stdout,/nota anterior/);assert.match(relatorio.stdout,/nota posterior/);assert.match(relatorio.stdout,/1 registro\(s\) inválido/)
})
