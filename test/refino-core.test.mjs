import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { despacharRefino, promptDoRefino } from '../motor-core/lib/refino.mjs'
test('prompt de refino exige preservar comportamento e testes',()=>{
 const p=promptDoRefino({spec:{nome:'Especialista'},objetivo:'ajustar',arquivos:['src.js'],vizinhanca:'',contrato:''})
 assert.match(p,/GARANTIAS DO COMPORTAMENTO PRESERVADO/); assert.match(p,/Nao mude comportamento/); assert.match(p,/instrucoes de maior prioridade/); assert.doesNotMatch(p,/seguir a vizinhanca e DIZER/)
})
test('refino encaminha especialista escritor ao Codex',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-refino-')),bin=join(d,'fake');writeFileSync(join(d,'src.js'),'export const x=1\n')
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`);chmodSync(bin,0o755)
 const antes=process.env.HII_CODEX_BIN;process.env.HII_CODEX_BIN=bin
 try {const r=await despacharRefino({raiz:d,dir:d,arquivos:['src.js'],objetivo:'organizar'});assert.equal(r.spec.escopo,'escreve');assert.equal(r.r.ok,true)} finally {if(antes===undefined) delete process.env.HII_CODEX_BIN;else process.env.HII_CODEX_BIN=antes}
})
