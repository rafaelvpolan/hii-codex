import { test } from 'node:test'
import assert from 'node:assert/strict'
import { criarCache } from './cache.mjs'
test('isola tenants e preserva valores falsy', () => { const c = criarCache(); c.set('a','x',0); c.set('b','x',false); assert.equal(c.get('a','x'),0); assert.equal(c.get('b','x'),false); assert.equal(c.delete('a','x'),true); assert.equal(c.delete('a','x'),false); assert.equal(c.get('b','x'),false) })
test('valida campos sem colisão de delimitadores', () => { const c = criarCache(); for (const v of ['', null, 1]) assert.throws(() => c.set(v,'x',1), TypeError); c.set('a:b','c',1); c.set('a','b:c',2); assert.equal(c.get('a:b','c'),1); assert.equal(c.get('a','b:c'),2) })
