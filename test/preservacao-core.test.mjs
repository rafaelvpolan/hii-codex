import { test } from 'node:test'
import assert from 'node:assert/strict'
import { caminhosQueMudaram, alcancadosPelaEntrega, partesDaMicrotask, partesQueMudaram } from '../motor-core/lib/preservacao.mjs'
test('mudança de escopo e contrato identifica trabalho que precisa revalidação',()=>{
 assert.deepEqual(alcancadosPelaEntrega(['src/a.js','outro/b.js'],caminhosQueMudaram(['src'],['nova'])),['src/a.js'])
 const m={id:'m',arquivos:['src/a.js'],criterios:['lint']}
 const p={criterios:[{id:'lint',descricao:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}]}
 const antes=partesDaMicrotask(m,p), depois=partesDaMicrotask(m,{...p,garantias:['preservar acesso']})
 assert.ok(partesQueMudaram(antes,depois).includes('contexto'))
})
