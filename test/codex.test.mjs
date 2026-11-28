import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { despacharCodex } from '../lib/codex.mjs'
const dir = () => mkdtempSync(join(tmpdir(), 'hii-test-'))
test('recusa escopo e limite que não consegue comprovar', async () => {
  assert.equal((await despacharCodex({spec:{escopo:'desconhecido'}})).ok, false)
  assert.match((await despacharCodex({spec:{escopo:'read-only'}, tetoUsd: 2})).motivo, /limite/)
})
test('coleta resposta e uso, sem inventar custo', async () => {
  const d = dir(), bin = join(d, 'fake')
  writeFileSync(bin, `#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"thread.started","thread_id":"s1"}' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":7,"output_tokens":2}}'\n`); chmodSync(bin, 0o755)
  const r = await despacharCodex({raiz:d, dirLog:d, spec:{id:'x',escopo:'read-only'}, prompt:'oi'}, {bin})
  assert.equal(r.ok, true); assert.equal(r.texto, 'OK'); assert.equal(r.usage.input_tokens, 7); assert.equal(r.custoUsd, null)
  assert.match(readFileSync(r.log, 'utf8'), /turn.completed/)
})
test('saída parcial não aprova', async () => {
  const d = dir(), bin = join(d, "fake"); writeFileSync(bin, `#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}'\n`); chmodSync(bin, 0o755)
  assert.equal((await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi'},{bin})).ok, false)
})

test('timeout termina processos no grupo antes de uma escrita tardia', async () => {
  const d = dir(), bin = join(d, 'fake'), marker = join(d, 'marker')
  writeFileSync(bin, `#!/bin/sh\n(sleep 1; printf x > '${marker}') >/dev/null 2>&1 &\nsleep 10\n`); chmodSync(bin, 0o755)
  const r = await despacharCodex({raiz:d, dirLog:d, spec:{id:'x',escopo:'read-only'}, prompt:'oi',timeoutMs:100},{bin})
  assert.equal(r.timeout, true); assert.equal(r.ok, false)
  await new Promise(resolve => setTimeout(resolve, 1300))
  assert.equal(existsSync(marker), false)
})

test('seleciona sandbox de escrita apenas para escopo escritor', async () => {
 const d = dir(), bin = join(d, 'fake'), args = join(d, 'args')
 writeFileSync(bin, `#!/bin/sh\nprintf '%s\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin, 0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',modelo:'modelo-teste'},{bin})
 assert.equal(r.ok,true); assert.match(readFileSync(args,'utf8'), /--sandbox\nworkspace-write/); assert.match(readFileSync(args,'utf8'), /--model\nmodelo-teste/); assert.equal(r.modeloSolicitado,'modelo-teste')
})

test('sob node --test nunca invoca Codex real implicitamente', async () => {
 const d=dir(); const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi'})
 assert.equal(r.ok,false); assert.match(r.motivo,/binário Codex falso/)
})

test('aplica perfil da arena somente ao workspace correspondente', async () => {
 const d=dir(), bin=join(d,'fake'), args=join(d,'args')
 writeFileSync(bin, `#!/bin/sh\nprintf '%s\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',perfilArena:{workspace:d}},{bin})
 assert.equal(r.ok,true); assert.match(readFileSync(args,'utf8'),/default_permissions="arena"/); assert.doesNotMatch(readFileSync(args,'utf8'),/--sandbox/)
 const outro=dir(); const x=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',perfilArena:{workspace:outro}},{bin}); assert.equal(x.ok,false); assert.match(x.motivo,/não corresponde/)
})
