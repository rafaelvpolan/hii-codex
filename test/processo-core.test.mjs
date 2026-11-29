import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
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


test('namespace encerra descendente que cria nova sessão', {skip:process.platform!=='linux'}, async t=>{
 const probe=spawnSync('bwrap',['--unshare-pid','--die-with-parent','--bind','/','/','--proc','/proc','--','/bin/true'],{encoding:'utf8'})
 if(probe.status!==0) return t.skip('namespace de PID indisponível neste ambiente')
 const d=mkdtempSync(join(tmpdir(),'hii-sessao-')), marcador=join(d,'escrita')
 const r=await run('/bin/sh',['-c',`setsid /bin/sh -c "sleep 1; printf x > '${marcador}'" >/dev/null 2>&1 & exit 0`],{cwd:d,timeoutMs:5000,conterDescendentes:true})
 assert.equal(r.err,null); await new Promise(resolve=>setTimeout(resolve,1300)); assert.equal(existsSync(marcador),false)
})

test('namespace encerra descendente que cria sessão também no timeout', {skip:process.platform!=='linux'}, async t=>{
 const probe=spawnSync('bwrap',['--unshare-pid','--die-with-parent','--bind','/','/','--proc','/proc','--','/bin/true'],{encoding:'utf8'})
 if(probe.status!==0) return t.skip('namespace de PID indisponível neste ambiente')
 const d=mkdtempSync(join(tmpdir(),'hii-sessao-timeout-')), marcador=join(d,'escrita')
 const r=await run('/bin/sh',['-c',`setsid /bin/sh -c "sleep 1; printf x > '${marcador}'" >/dev/null 2>&1 & sleep 10`],{cwd:d,timeoutMs:100,conterDescendentes:true})
 assert.equal(r.timeout,true); await new Promise(resolve=>setTimeout(resolve,1300)); assert.equal(existsSync(marcador),false)
})


test('namespace permite escrita autorizada e falha sem Bubblewrap', {skip:process.platform!=='linux'}, async t=>{
 const probe=spawnSync('bwrap',['--unshare-pid','--die-with-parent','--bind','/','/','--proc','/proc','--','/bin/true'],{encoding:'utf8'})
 if(probe.status!==0) return t.skip('namespace de PID indisponível neste ambiente')
 const d=mkdtempSync(join(tmpdir(),'hii-sessao-controle-')), marcador=join(d,'ok')
 const r=await run('/bin/sh',['-c',`printf x > '${marcador}'`],{cwd:d,timeoutMs:5000,conterDescendentes:true})
 assert.equal(r.err,null); assert.equal(existsSync(marcador),true)
 const indisponivel=await run('/bin/true',[],{cwd:d,timeoutMs:5000,conterDescendentes:true,env:{PATH:'/nao-existe'}})
 assert.notEqual(indisponivel.err,null)
})
