import { test } from 'node:test'
import assert from 'node:assert/strict'
import { documentoDeDerivados, conferirDerivados } from '../motor-core/lib/derivados.mjs'
test('detecta ausência ou enfraquecimento de critério obrigatório',()=>{
 const criterio={id:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}
 const doc=documentoDeDerivados([criterio],['src'])
 assert.equal(conferirDerivados(doc,{criterios:[]}).faltando.length,1)
 assert.equal(conferirDerivados(doc,{criterios:[{...criterio,obrigatorio:false}]}).trocados.length,1)
 assert.equal(conferirDerivados(doc,{criterios:[criterio]}).trocados.length,0)
})


test('não aprova quando a referência dos critérios está ausente',()=>{
 const r=conferirDerivados(null,{criterios:[]}); assert.equal(r.faltando[0].id,'referencia-de-criterios-ausente')
})
