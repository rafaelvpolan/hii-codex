import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { tetoDeArquivosDaEntrega } from '../motor-core/lib/perfil.mjs'
import { conferirTetoDeArquivos, sugerirCorteDaEntrega } from '../motor-core/lib/escopo-da-entrega.mjs'

function repo(perfil) {
 const dir=mkdtempSync(join(tmpdir(),'hii-perfil-teto-'))
 if(perfil!==undefined){mkdirSync(join(dir,'.motor'));writeFileSync(join(dir,'.motor','perfil.json'),typeof perfil==='string'?perfil:JSON.stringify(perfil))}
 return dir
}

test('E-274: teto declarado é regra e ausência é informativa',()=>{
 for(const [valor,esperado] of [[{maxArquivosPorEntrega:12},{teto:12,declarado:true}],[{maxArquivosPorEntrega:true},{teto:30,declarado:true}],[{}, {teto:30,declarado:false}],[undefined,{teto:30,declarado:false}]]){
  const d=repo(valor);try{assert.deepEqual(tetoDeArquivosDaEntrega(d),esperado)}finally{rmSync(d,{recursive:true,force:true})}
 }
 const arquivos=Array.from({length:31},(_,i)=>`src/f${i}.ts`)
 assert.equal(conferirTetoDeArquivos(arquivos,{teto:30,declarado:true}).informativo,false)
 assert.equal(conferirTetoDeArquivos(arquivos,{teto:30,declarado:false}).informativo,true)
})

test('perfil de teto inválido não vira regra inexistente',()=>{
 for(const valor of ['{invalido',{maxArquivosPorEntrega:-3},{maxArquivosPorEntrega:'trinta'},{maxArquivosPorEntrega:2.5},{maxArquivosPorEntrega:0},{maxArquivosPorEntrega:false},{maxArquivosPorEntrega:null}]){
  const d=repo(valor);try{assert.throws(()=>tetoDeArquivosDaEntrega(d),/perfil|teto|configuração/i)}finally{rmSync(d,{recursive:true,force:true})}
 }
 assert.throws(()=>conferirTetoDeArquivos(['src/a.js'],{teto:NaN,declarado:true}),/teto/i)
})

test('E-274: corte respeita dependências e mantém cada arquivo uma vez',()=>{
 const fontes={'src/porta.ts':'export interface P {}','src/repo.ts':"import { P } from './porta'",'src/uso.ts':"import { R } from './repo'",'src/repo.spec.ts':"import { R } from './repo'"}
 const arquivos=Object.keys(fontes),fatias=sugerirCorteDaEntrega(arquivos,p=>fontes[p]??'',2)
 assert.ok(fatias.every(f=>f.arquivos.length<=2));assert.deepEqual(fatias.flatMap(f=>f.arquivos).sort(),[...arquivos].sort())
 const onde=a=>fatias.findIndex(f=>f.arquivos.includes(a))
 assert.ok(onde('src/porta.ts')<=onde('src/repo.ts'));assert.ok(onde('src/repo.ts')<=onde('src/uso.ts'));assert.ok(onde('src/repo.ts')<=onde('src/repo.spec.ts'))
})
