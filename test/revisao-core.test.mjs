import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { juntarLentes, despacharLentes, TODAS_AS_LENTES } from '../motor-core/lib/revisao.mjs'
test('consolidação não aprova ausência ou veredito inválido',()=>{
 assert.throws(()=>juntarLentes([]),/ausentes/)
 assert.throws(()=>juntarLentes([{lente:{id:'x'},veredito:{verdict:'invalido'}}]),/inválido/)
 const r=juntarLentes([{lente:{id:'x'},veredito:{verdict:'APPROVED',reason:'ok'}},{lente:{id:'y'},veredito:{verdict:'BLOCKED',reason:'erro',criterio:'c-seguranca'}}])
 assert.equal(r.verdict,'BLOCKED')
})
test('despacha lentes com sandbox somente leitura',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-revisao-')),bin=join(d,'fake')
 const v=JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})
 const ev=[{type:'item.completed',item:{type:'agent_message',text:v}},{type:'turn.completed',usage:{input_tokens:1,output_tokens:1}}]
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\\n' '${ev.map(JSON.stringify).join("' '")}'\n`); chmodSync(bin,0o755)
 const antes=process.env.HII_CODEX_BIN;process.env.HII_CODEX_BIN=bin
 try {const r=await despacharLentes({raiz:d,dir:d,rotulo:'r',objetivo:'avaliar',diff:'',lentes:TODAS_AS_LENTES.slice(0,2)});assert.equal(r.length,2);assert.ok(r.every(x=>x.r.ok && x.spec.escopo==='read-only'))}
 finally {if(antes===undefined)delete process.env.HII_CODEX_BIN;else process.env.HII_CODEX_BIN=antes}
})
