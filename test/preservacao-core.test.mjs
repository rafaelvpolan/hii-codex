import { test } from 'node:test'
import assert from 'node:assert/strict'
import { caminhosQueMudaram, alcancadosPelaEntrega, partesDaMicrotask, partesQueMudaram, hashDasPartes } from '../motor-core/lib/preservacao.mjs'
test('mudança de escopo e contrato identifica trabalho que precisa revalidação',()=>{
 assert.deepEqual(alcancadosPelaEntrega(['src/a.js','outro/b.js'],caminhosQueMudaram(['src'],['nova'])),['src/a.js'])
 const m={id:'m',arquivos:['src/a.js'],criterios:['lint']}
 const p={criterios:[{id:'lint',descricao:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}]}
 const antes=partesDaMicrotask(m,p), depois=partesDaMicrotask(m,{...p,garantias:['preservar acesso']})
 assert.ok(partesQueMudaram(antes,depois).includes('contexto'))
})

test('E-239: comando muda escritor, mas não leitor; descrição e título mudam trabalho relevante',()=>{
 const criterio={id:'teste',descricao:'prova',obrigatorio:true,comando:{binario:'node',argumentos:['a'],diretorio:'.'}}
 const mt={id:'m',titulo:'corrigir acesso',arquivos:['src/a.js'],criterios:['teste'],instrucao:'ajuste'}
 const anterior={criterios:[criterio],microtasks:[]}
 const depois={criterios:[{...criterio,comando:{...criterio.comando,argumentos:['b']}}],microtasks:[]}
 const h=(m,p,projetista=false)=>hashDasPartes(partesDaMicrotask(m,p,projetista))
 assert.equal(h({...mt,escopo:'read-only'},anterior),h({...mt,escopo:'read-only'},depois))
 assert.equal(h({...mt,escopo:'read-only'},anterior,true),h({...mt,escopo:'read-only'},depois,true))
 assert.notEqual(h(mt,anterior),h(mt,depois))
 assert.notEqual(h({...mt,escopo:'read-only'},anterior),h({...mt,escopo:'read-only'}, {...anterior,criterios:[{...criterio,descricao:'outra'}]}))
 assert.equal(h({...mt,arquivos:['src/a.js','src/b.js']},anterior),h({...mt,arquivos:['src/b.js','src/a.js']},anterior))
 assert.notEqual(h(mt,anterior),h({...mt,titulo:'remover acesso'},anterior))
 const projetista={...mt,id:'desenhar',escopo:'read-only'}
 assert.notEqual(h(projetista,{...anterior,microtasks:[mt]},true),h(projetista,{...anterior,microtasks:[{...mt,titulo:'remover acesso'}]},true))
})
