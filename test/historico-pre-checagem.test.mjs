import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ajustarFormatacao, arquivosParaAjustar, preChecarMicrotask } from '../motor-core/lib/pre-checagem.mjs'

function cenario() {
 const raiz=mkdtempSync(join(tmpdir(),'hii-pre-historico-'))
 mkdirSync(join(raiz,'core','src'),{recursive:true})
 const spec='core/src/a.spec.ts'; writeFileSync(join(raiz,spec),'expect(x).toBe( 1 )\n')
 const rodados=[]
 const executar=async(bin,args)=>{rodados.push([bin.split('/').pop(),...args].join(' '));if(bin.endsWith('prettier')&&args.includes('--write'))writeFileSync(join(raiz,spec),'expect(x).toBe(1)\n');return {stdout:'',stderr:'',err:null}}
 const criterios=[{id:'teste',obrigatorio:true,comando:{binario:'./node_modules/.bin/jest',argumentos:['--config','jest.config.ts'],diretorio:'core'}},{id:'format',obrigatorio:true,comando:{binario:'./node_modules/.bin/prettier',argumentos:['--check','src'],diretorio:'core'}}]
 return {raiz,spec,rodados,executar,criterios,microtask:{id:'provar',criterios:['teste'],arquivos:[spec]}}
}

test('E-269: formatação obrigatória do plano cobre os testes escritos',async()=>{
 const c=cenario()
 try {
  const r=await ajustarFormatacao({...c,todosOsCriterios:true})
  assert.deepEqual(r.alterados,[c.spec]);assert.deepEqual(c.rodados,['prettier --write src/a.spec.ts'])
  assert.equal(readFileSync(join(c.raiz,c.spec),'utf8'),'expect(x).toBe(1)\n')
 } finally {rmSync(c.raiz,{recursive:true,force:true})}
})

test('E-269: critérios opcionais não são executados por todosOsCriterios',async()=>{
 const c=cenario()
 try {
  const antes=await ajustarFormatacao({...c});assert.deepEqual(antes,{rodados:[],alterados:[]})
  const criterios=c.criterios.map(x=>x.id==='format'?{...x,obrigatorio:false}:x)
  const r=await ajustarFormatacao({...c,criterios,todosOsCriterios:true});assert.deepEqual(r.rodados,[])
 } finally {rmSync(c.raiz,{recursive:true,force:true})}
})

test('E-272: write set em diretório seleciona apenas arquivos tocados existentes',async()=>{
 const c=cenario()
 try {
  assert.deepEqual(arquivosParaAjustar(c.raiz,['core/src/'],[c.spec,'core/src/sumiu.ts','externo/x.ts']),[c.spec])
  assert.deepEqual(arquivosParaAjustar(c.raiz,['core/src'],null),[])
  const r=await ajustarFormatacao({...c,microtask:{...c.microtask,arquivos:['core/src/']},todosOsCriterios:true,tocados:[c.spec]})
  assert.deepEqual(r.alterados,[c.spec]);assert.deepEqual(c.rodados,['prettier --write src/a.spec.ts'])
 } finally {rmSync(c.raiz,{recursive:true,force:true})}
})

test('E-272: pré-checagem executa lint sobre arquivo tocado no diretório previsto',async()=>{
 const c=cenario()
 try {
  const chamadas=[];const executar=async(bin,args)=>{chamadas.push([bin.split('/').pop(),...args].join(' '));return {stdout:'',stderr:'erro de lint',err:new Error('falhou')}}
  const comando={binario:'./node_modules/.bin/eslint',argumentos:['--config','eslint.config.mjs','src'],diretorio:'core'}
  const r=await preChecarMicrotask({raiz:c.raiz,criterios:[{id:'lint',comando}],microtask:{id:'construir',criterios:['lint'],arquivos:['core/src/']},tocados:[c.spec],executar})
  assert.deepEqual(chamadas,['eslint --config eslint.config.mjs src/a.spec.ts']);assert.equal(r.rodados[0].ok,false)
 } finally {rmSync(c.raiz,{recursive:true,force:true})}
})
