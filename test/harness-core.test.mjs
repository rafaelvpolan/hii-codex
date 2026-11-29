import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { despacharEspecialista, promptDoEspecialista, avisoDoNodeModulesFora } from '../motor-core/lib/harness.mjs'

test('harness encaminha especialista ao Codex e registra a resposta', async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-harness-')), bin=join(d,'fake'), args=join(d,'args'), entrada=join(d,'entrada')
 writeFileSync(bin,`#!/bin/sh\nprintf '%s\\n' "$@" > '${args}'\ncat > '${entrada}'\nprintf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"pronto"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"cache_write_input_tokens":0,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const anterior=process.env.HII_CODEX_BIN; process.env.HII_CODEX_BIN=bin
 try {
  const r=await despacharEspecialista({raiz:d,dirLog:d,spec:{id:'s',escopo:'read-only',perfil:{effort:'low'}},modelo:'gpt-6.1-sol',prompt:'teste'})
  assert.equal(r.ok,true); assert.equal(r.texto,'pronto'); assert.equal(r.usage.output_tokens,1)
  assert.match(readFileSync(args,'utf8'),/model_reasoning_effort="low"/)
  const promptEnviado=readFileSync(entrada,'utf8'); assert.match(promptEnviado,/<politica-de-banco>/); assert.match(promptEnviado,/banco compartilhado/i); assert.match(promptEnviado,/Não tente contornar/)
 } finally { if(anterior===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=anterior }
})


test('prompt usa sintaxe de skills Codex e não promete isolamento inexistente',()=>{
 const prompt=promptDoEspecialista({spec:{nome:'A',area:'codigo',instrucao:'implemente',escopo:'escreve',skills:['teste']},objetivo:'corrigir',microtask:{id:'m',titulo:'ajuste',instrucao:'faça',arquivos:['a.js']},criterios:[]})
 assert.match(prompt,/\$teste/); assert.doesNotMatch(prompt,/rode \/teste/)
 assert.doesNotMatch(avisoDoNodeModulesFora({link:'node_modules',alvo:'/tmp/alvo'},'/tmp/repo'),/--restricted/)
})
