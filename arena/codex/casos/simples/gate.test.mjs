import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slug } from './slug.mjs'
test('normaliza acentos, pontuação e bordas', () => { assert.equal(slug('  Ação & Café!  '), 'acao-cafe'); assert.equal(slug('--'), ''); assert.equal(slug('  A__B  '), 'a-b') })
test('rejeita entradas que não sejam texto', () => { for (const v of [null, 5, {}, undefined]) assert.throws(() => slug(v), TypeError) })
