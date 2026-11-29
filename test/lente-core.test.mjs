import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { julgarMicrotask, conferirResultadoDaLente } from '../motor-core/lib/lente-microtask.mjs'
test('lente executa Codex e valida veredito estruturado',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-lente-')), bin=join(d,'fake')
 const msg=JSON.stringify({verdict:'APPROVED',reason:'sem defeitos',criterio:'',questions:[]})
 const events=[{type:'item.completed',item:{type:'agent_message',text:msg}},{type:'turn.completed',usage:{input_tokens:1,output_tokens:1}}]
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\\n' '${events.map(JSON.stringify).join("' '")}'\n`); chmodSync(bin,0o755)
 const anterior=process.env.HII_CODEX_BIN; process.env.HII_CODEX_BIN=bin
 try { const r=await julgarMicrotask({raiz:d,dirLog:d,spec:{id:'lente',escopo:'read-only'},prompt:'revise'}); assert.equal(r.veredito.verdict,'APPROVED'); assert.equal(r.fonte,'structured_output') }
 finally {if(anterior===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=anterior}
})
test('recusa resultado emitido para outra árvore',()=>{
 const plano={rotulo:'r',impressao:'i',fingerprint:'fp1'}
 assert.throws(()=>conferirResultadoDaLente({...plano,fingerprint:'fp2'},plano),/fingerprint/)
})


test('lente recusa escopo escritor antes do despacho',async()=>{
 await assert.rejects(julgarMicrotask({spec:{escopo:'escreve'}}),/read-only/)
})
