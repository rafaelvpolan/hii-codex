import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, symlinkSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gravarVeredictoDaLente, lentesGravadas, vereditoNoTexto } from '../motor-core/lib/veredito.mjs'

test('extrai veredito com objeto aninhado e chaves em texto', () => {
 const x=vereditoNoTexto('prosa {"verdict":"BLOCKED","questions":[{"q":"chave } aqui"}]} fim')
 assert.equal(x.verdict,'BLOCKED'); assert.equal(x.questions[0].q,'chave } aqui')
})
test('veredito recusa travessia no identificador', () => {
 const d=mkdtempSync(join(tmpdir(),'veredito-')); const p={dir:d,rotulo:'../escape',lente:'teste',veredito:{verdict:'APPROVED'},r:{ok:true}}
 assert.throws(()=>gravarVeredictoDaLente(p),/identificador/); assert.equal(existsSync(join(d,'escape-teste.json')),false)
})
test('veredito recusa pasta de lentes que seja symlink', () => {
 const d=mkdtempSync(join(tmpdir(),'veredito-')), externo=join(d,'externo'), sessao=join(d,'sessao'); mkdirSync(externo);mkdirSync(sessao);symlinkSync(externo,join(sessao,'lentes'))
 const p={dir:sessao,rotulo:'r1',lente:'teste',veredito:{verdict:'APPROVED'},r:{ok:true}}
 assert.throws(()=>gravarVeredictoDaLente(p),/symlink/);assert.throws(()=>lentesGravadas(sessao,'r1'),/symlink/);assert.equal(existsSync(join(externo,'r1-teste.json')),false)
})
