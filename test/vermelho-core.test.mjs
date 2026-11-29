import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, symlinkSync, existsSync, lstatSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import { arvoreDoRefazer } from '../motor-core/lib/vermelho.mjs'
test('refazer monta árvore descartável sem aceitar travessia',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-vermelho-')); const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'})
 git('init','-q');git('config','user.name','test');git('config','user.email','test@example.invalid')
 writeFileSync(join(d,'teste.js'),'export const valor=1\n');git('add','.');git('commit','-qm','base')
 for (const invalido of ['../fora','/tmp/fora','a/../../fora','C:\\fora']) await assert.rejects(arvoreDoRefazer(d,'HEAD',[invalido],['.']),/inválido/)
 await assert.rejects(arvoreDoRefazer(d,'HEAD',['teste.js'],['../fora']),/inválido/)
 const a=await arvoreDoRefazer(d,'HEAD',['teste.js'],['.'])
 try { assert.equal(readFileSync(join(a.dir,'teste.js'),'utf8'),'export const valor=1\n') } finally {a.limpar()}
})


test('não cria node_modules fora da árvore por diretório symlinkado',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-refazer-links-')),repo=join(d,'repo'),alvo=mkdtempSync(join(tmpdir(),'hii-alvo-')),nome=basename(alvo),origem=join(d,nome)
 mkdirSync(repo);mkdirSync(origem);mkdirSync(join(origem,'node_modules'));symlinkSync(`../${nome}`,join(repo,'link'))
 const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'});git('init','-q');git('config','user.name','test');git('config','user.email','test@example.invalid')
 writeFileSync(join(repo,'teste.js'),'export const valor=1\n');git('add','.');git('commit','-qm','base')
 const a=await arvoreDoRefazer(repo,'HEAD',['teste.js'],['link'])
 try {assert.equal(lstatSync(join(a.dir,'link')).isSymbolicLink(),true);assert.equal(existsSync(join(alvo,'node_modules')),false)} finally {a.limpar()}
})
