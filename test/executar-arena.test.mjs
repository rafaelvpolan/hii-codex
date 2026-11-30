import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { executar } from '../arena/codex/executar.mjs'
import { criarAmbiente } from '../arena/codex/ambiente.mjs'
import { fingerprint } from '../arena/codex/fingerprint.mjs'

test('recusa iniciar enquanto o motor não estiver completo', async () => {
 await assert.rejects(executar({rodada:'/nao-usado',variante:'hii-codex',modelo:'gpt-6.1-sol'}),/motor completo/)
})

test('registra execução com modelo, tokens e isolamento ainda parcial', async () => {
 const d=mkdtempSync(join(tmpdir(),'runner-')), repo=join(d,'repo'), rodada=join(d,'rodada'), auth=join(d,'auth'), bin=join(d,'fake')
 mkdirSync(repo); for (const n of ['skills','bin','lib','motor-core','node_modules']) cpSync(resolve(n),join(repo,n),{recursive:true,verbatimSymlinks:true})
 mkdirSync(join(repo,'arena','codex','casos','simples'),{recursive:true})
 cpSync(resolve('arena/codex/casos/simples/gate.test.mjs'),join(repo,'arena','codex','casos','simples','gate.test.mjs'))
 cpSync(resolve('arena/codex/perfil.mjs'),join(repo,'arena','codex','perfil.mjs'))
 for(const n of ['package.json','package-lock.json']) cpSync(resolve(n),join(repo,n))
 writeFileSync(join(repo,'motor-core','capacidades.json'),'{"cicloCompleto":true}')
 writeFileSync(auth,'fake'); writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}' '{"type":"turn.completed","usage":{"input_tokens":100,"cached_input_tokens":0,"cache_write_input_tokens":0,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 execFileSync(process.execPath,[resolve('arena/codex/preparar.mjs'),'simples',rodada])
 const link=join(repo,'node_modules','escape');symlinkSync(auth,link)
 assert.throws(()=>criarAmbiente({workspace:join(rodada,'hii-codex'),variante:'hii-codex',repo,authFile:auth}),/fora de node_modules/)
 unlinkSync(link)
 const opts={rodada,variante:'hii-codex',modelo:'gpt-6.1-sol',repo,authFile:auth,bin,verificador:()=>({ok:true}),versaoCodex:()=> 'fake'}
 const r=await executar(opts); assert.equal(r.ok,true); assert.equal(r.integridadeGit,true); assert.equal(r.isolamento,'parcial'); assert.equal(r.custoUsd,null); assert.equal(r.custoEquivalenteApi.tipo,'equivalente_api_padrao')
 const salvo=JSON.parse(readFileSync(join(rodada,'execucoes','hii-codex','execucao.json'))); assert.equal(salvo.base,r.base); assert.equal(r.arvoreFinal,fingerprint(join(rodada,'hii-codex'))); assert.equal(salvo.arvoreFinal,r.arvoreFinal)
 await assert.rejects(executar(opts))
 const outra=join(d,'outra-rodada');execFileSync(process.execPath,[resolve('arena/codex/preparar.mjs'),'simples',outra])
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\ngit checkout -qb outra\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"output_tokens":1}}'\n`)
 const alterado=await executar({...opts,rodada:outra});assert.equal(alterado.ok,false);assert.equal(alterado.integridadeGit,false)
})
