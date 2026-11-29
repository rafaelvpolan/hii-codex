import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fasesAplicaveis, avaliarQuando, lerCadeia } from '../motor-core/lib/cadeia.mjs'
test('fase aplicável não desaparece quando especialista não existe',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-cadeia-'));mkdirSync(join(d,'.motor'))
 writeFileSync(join(d,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'verificar',rotulo:'Verificar',quando:'sempre',especialista:'inexistente'}]}))
 assert.throws(()=>fasesAplicaveis({arquivos:[],titulo:''},d),/especialista inexistente/)
})
test('condição sempre permanece aplicável',()=>{
 assert.equal(avaliarQuando('sempre',{},{}).vale,true)
})


test('condições inválidas ou gatilho sem especialista não escondem fases',()=>{
 for(const c of ['desconhecida','sempre+','diff-maior-que:-1','gatilho:ausente']) assert.throws(()=>avaliarQuando(c,{arquivos:[]},{especialistas:[]}),/inválida|desconhecida|inexistente/)
 assert.throws(()=>avaliarQuando(['sempre','desconhecida'],{arquivos:[]},{especialistas:[]}),/desconhecida/)
})


test('recusa fases com identificador duplicado',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-fases-'));mkdirSync(join(d,'.motor'))
 const fase={id:'mesma',rotulo:'Fase',quando:'sempre',papel:'implementador'}
 writeFileSync(join(d,'.motor','cadeia.json'),JSON.stringify({fases:[fase,{...fase,rotulo:'Outra'}]}))
 assert.throws(()=>lerCadeia(d),/duplicado/)
})
