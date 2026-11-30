import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
const run=(...args)=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),...args],{encoding:'utf8'})
test('CLI recusa flags desconhecidas e ajuda não executa',()=>{
 assert.equal(run('modo','--help').status,0)
 assert.equal(run('modo','tarefa','--nao-existe').status,2)
 assert.equal(run('modo','tarefa','--arquivos','x','--arquivos','y').status,2)
 const r=run('modo','documentar','--json'); assert.equal(r.status,0); assert.doesNotThrow(()=>JSON.parse(r.stdout))
})

test('chave exige terminal e rejeita argumentos indevidos',()=>{
 const r=run('chave','definir'); assert.equal(r.status,2); assert.match(r.stderr,/terminal interativo/);
 assert.equal(run('chave','definir','--extra').status,2);
})
