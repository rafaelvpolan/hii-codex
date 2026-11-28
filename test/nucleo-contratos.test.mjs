import { test } from 'node:test'
import assert from 'node:assert/strict'
import { casaCaminho } from '../motor-core/lib/base.mjs'
import { subprojetosDoPlano, arquivosDaRaizDoPlano, foraDosSubprojetos } from '../motor-core/lib/escopo-da-entrega.mjs'
import { linguagemDe, legivel } from '../motor-core/lib/independencia.mjs'
import { cortarDiff } from '../motor-core/lib/revisao-humana.mjs'

test('globs mantêm limites de diretório', () => {
 assert.equal(casaCaminho('src/**/*.vue','src/a/b.vue'),true); assert.equal(casaCaminho('src/*.vue','src/a/b.vue'),false); assert.equal(casaCaminho('src/**/*.vue','src/b.vue'),true)
})
test('entrega aponta alterações fora do escopo', () => {
 const plano={microtasks:[{arquivos:['web/a.ts','README.md']}]}, subs=subprojetosDoPlano(plano), raiz=arquivosDaRaizDoPlano(plano)
 assert.deepEqual(subs,['web']); assert.deepEqual(foraDosSubprojetos(['web/a.ts','api/x.ts','README.md'],subs,raiz),['api/x.ts'])
})
test('linguagem sem leitor é identificada sem declarar independência', () => {
 assert.equal(legivel('app.ts'),true); assert.equal(legivel('app.py'),false); assert.equal(linguagemDe('app.py'),'Python')
})
test('diff cortado identifica arquivos omitidos', () => {
 const patch='diff --git a/a b/a\n+abc\ndiff --git a/b b/b\n+def\n'
 const r=cortarDiff(patch,30); assert.equal(r.cortado,true); assert.ok(r.fora.some(x=>x.startsWith('b'))); assert.ok(r.cobertura<100)
})
