import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { julgarMicrotask, conferirResultadoDaLente, promptDaLenteDaMicrotask } from '../motor-core/lib/lente-microtask.mjs'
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


test('E-254: prompt informa etapas seguintes e descarta achado de volta sem diff',()=>{
 const base={objetivo:'ajustar',alvo:'m1',titulo:'Atualizar',instrucao:'mover',motivos:[],nomes:'M a.js',patch:'+x',volta:2}
 const prompt=promptDaLenteDaMicrotask({...base,anterior:'falta arquivo futuro',anteriorSemDiff:true,depois:[{id:'m2',titulo:'Criar',arquivos:['src/futuro.js']}],vermelho:['provar']})
 assert.match(prompt,/m2: Criar — arquivos: src\/futuro.js/);assert.match(prompt,/Vermelho provado de proposito por: provar/)
 assert.match(prompt,/NAO e pendencia desta microtask/);assert.doesNotMatch(prompt,/falta arquivo futuro/)
 const normal=promptDaLenteDaMicrotask({...base,anterior:'erro real'})
 assert.match(normal,/reparo do apontamento anterior \(\"erro real\"\)/);assert.doesNotMatch(normal,/PROXIMAS MICROTASKS/)
})


test('timeout informado à lente é aplicado ao despacho',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-lente-timeout-')),bin=join(d,'fake')
 writeFileSync(bin,'#!/bin/sh\ncat >/dev/null\nsleep 5\n');chmodSync(bin,0o755)
 const anterior=process.env.HII_CODEX_BIN;process.env.HII_CODEX_BIN=bin
 try {const r=await julgarMicrotask({raiz:d,dirLog:d,spec:{id:'lente',escopo:'read-only'},prompt:'revise',timeoutMs:50});assert.equal(r.r.timeout,true);assert.equal(r.veredito,null)}
 finally {if(anterior===undefined)delete process.env.HII_CODEX_BIN;else process.env.HII_CODEX_BIN=anterior}
})
