import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { ancorarOnda, abrirIsolamento, limparIsolamento, pastaDaOnda } from '../motor-core/lib/isolamento.mjs'

test('isolamento rejeita identificadores inseguros e limpeza alheia', async () => {
 assert.throws(()=>pastaDaOnda('../../fora'),/invalido/)
 await assert.rejects(limparIsolamento('/tmp',[{id:'x',dir:'/tmp/alheio'}]),/nao pertence/)
})

test('onda usa diretório único sem apagar pasta preexistente', async () => {
 const repo=mkdtempSync(join(tmpdir(),'onda-repo-')), id=`teste-${randomUUID()}`, anterior=pastaDaOnda(id)
 const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim()
 git('init','-q');writeFileSync(join(repo,'base.txt'),'base');git('add','base.txt');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base')
 mkdirSync(anterior); writeFileSync(join(anterior,'sentinela'),'preservar')
 try {
  const ancora=await ancorarOnda(repo), iso=await abrirIsolamento(repo,id,['m1'],ancora)
  assert.notEqual(iso.pasta,anterior); assert.equal(existsSync(join(anterior,'sentinela')),true)
  await limparIsolamento(repo,[...iso.postos,iso.consolidacao]); assert.equal(existsSync(join(anterior,'sentinela')),true)
 } finally { rmSync(anterior,{recursive:true,force:true}) }
})
