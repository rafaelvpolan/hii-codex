import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportacoes } from '../tools/analise-exports.mjs'

test('compara declarações desconsiderando comentários e apresentação dos literais',()=>{
 const a=exportacoes('export function f(x) { return x + 1; }')
 const b=exportacoes('// comentário\nexport function f ( x ){return x+1.0}')
 const c=exportacoes('export function f(x) { return x + 2; }')
 assert.equal(a.get('f'),b.get('f')); assert.notEqual(a.get('f'),c.get('f'))
})
test('identifica exports diretos, aliases, padrões e reexports',()=>{
 const r=exportacoes("export const {a: x, b} = valor; export function f(){}; export {f as g}; export * from './outro.mjs'; export {x as y} from './fonte.mjs'; export default 1")
 assert.deepEqual([...r.keys()].sort(),['* de ./outro.mjs','b','default','f','g','x','y'])
 assert.notEqual(r.get('g'),r.get('f'))
 assert.notEqual(r.get('y'),exportacoes("export {x as y} from './outra.mjs'").get('y'))
})
test('rejeita sintaxe inválida em vez de produzir inventário parcial',()=>{
 assert.throws(()=>exportacoes('export function {'))
})

test('export por lista inclui a declaração local referenciada',()=>{
 const a=exportacoes('function f(){return 1} export {f}')
 const b=exportacoes('function f(){return 2} export {f}')
 assert.notEqual(a.get('f'),b.get('f'))
})

test('export por lista inclui a origem de imports locais',()=>{
 const a=exportacoes("import {f} from './a.mjs'; export {f}")
 const b=exportacoes("import {f} from './b.mjs'; export {f}")
 assert.notEqual(a.get('f'),b.get('f'))
})
