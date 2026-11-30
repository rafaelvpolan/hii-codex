import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { lerNumstatZ, diffPorGit, classificarComFallbackGit } from '../skills/hii-review-pr/diff-git.mjs'

test('E-222 e E-225: fallback Git usa merge-base e reconhece renomeação real', t => {
 const d=mkdtempSync(join(tmpdir(),'hii-diff-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 const git=(...a)=>execFileSync('git',['-c','user.name=Teste','-c','user.email=teste@example.invalid',...a],{cwd:d,encoding:'utf8'})
 git('init','-q');mkdirSync(join(d,'src'));writeFileSync(join(d,'src','velho.js'),Array.from({length:30},(_,i)=>`linha ${i}\n`).join(''))
 git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD').trim()
 git('mv','src/velho.js','src/novo.js');git('commit','-qm','mover');const head=git('rev-parse','HEAD').trim()
 const opts={raiz:d,base,head,headEsperado:head}, r=classificarComFallbackGit({titulo:'refactor: mover',corpo:'',esperados:1},opts)
 assert.equal(r.ok,true,r.motivo);assert.equal(r.mergeBase,base);assert.equal(r.triagem.linhasProducao,0)
 assert.deepEqual(r.arquivos,[{path:'src/novo.js',additions:0,deletions:0,status:'renamed',anterior:'src/velho.js'}]);assert.match(r.diff,/rename from src\/velho.js/)
 assert.equal(classificarComFallbackGit({}, {...opts,headEsperado:base}).triagem.faixa,'pesada')
 assert.equal(diffPorGit({...opts,base:'-h'}).ok,false)
 assert.equal(diffPorGit({...opts,maxBytes:10}).ok,false)
 writeFileSync(join(d,'src','novo.js'),Array.from({length:30},(_,i)=>i < 5 ? `mudou ${i}\n` : `linha ${i}\n`).join(''))
 git('add','.');git('commit','-qm','editar');const editado=git('rev-parse','HEAD').trim()
 const mudanca=classificarComFallbackGit({titulo:'refactor: mover',corpo:'',esperados:1},{...opts,head:editado,headEsperado:editado})
 assert.equal(mudanca.ok,true);assert.equal(mudanca.arquivos[0].status,'renamed');assert.equal(mudanca.triagem.linhasProducao,10)
})

test('E-225: numstat rejeita registro truncado e preserva contagem binária desconhecida',()=>{
 const r=lerNumstatZ('0\t0\t\0antes\0depois\0-\t-\timg.png\0')
 assert.equal(r[0].anterior,'antes');assert.equal(r[0].path,'depois');assert.ok(Number.isNaN(r[1].additions))
 for (const s of ['1\t2\t\0antes\0','1\t2\tarquivo','-\t1\tarquivo\0','não é numstat\0']) assert.throws(()=>lerNumstatZ(s))
})
