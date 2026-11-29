import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../motor-core/lib/git.mjs'
test('timeout encerra processos do grupo antes de escrita atrasada', {skip:process.platform==='win32'}, async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-grupo-')), marcador=join(d,'escrita')
 const r=await run('/bin/sh',['-c',`(sleep 1; printf x > '${marcador}') >/dev/null 2>&1 & sleep 10`],{cwd:d,timeoutMs:100})
 assert.equal(r.timeout,true); assert.notEqual(r.err,null)
 await new Promise(resolve=>setTimeout(resolve,1300)); assert.equal(existsSync(marcador),false)
})


test('fim bem-sucedido não deixa subprocesso no grupo ativo', {skip:process.platform==='win32'}, async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-grupo-ok-')), marcador=join(d,'escrita')
 const r=await run('/bin/sh',['-c',`(sleep 1; printf x > '${marcador}') >/dev/null 2>&1 & printf pronto`],{cwd:d,timeoutMs:5000})
 assert.equal(r.err,null); assert.equal(r.stdout,'pronto')
 await new Promise(resolve=>setTimeout(resolve,1300)); assert.equal(existsSync(marcador),false)
})
