import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarArgumentos } from '../motor-core/lib/argv.mjs'
test('ajuda interrompe despacho e flags erradas são recusadas',()=>{
 assert.deepEqual(validarArgumentos('despachar',['--help']),{ajuda:true})
 assert.throws(()=>validarArgumentos('despachar',['--desconhecida']),/nada foi executado/)
 assert.throws(()=>validarArgumentos('despachar',['--ingerir']),/exige um valor/)
 assert.deepEqual(validarArgumentos('despachar',['--ingerir','arquivo.json']),{ajuda:false})
})
