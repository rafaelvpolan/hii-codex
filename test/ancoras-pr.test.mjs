import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { linhasDoDiff, validarAncora } from '../skills/hii-review-pr/ancoras.mjs'

test('E-231: âncora usa linha adicionada no arquivo do head e recusa diff truncado', t => {
 const dir=mkdtempSync(join(tmpdir(),'hii-ancora-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const git=(...args)=>execFileSync('git',['-c','user.name=Teste','-c','user.email=teste@example.invalid',...args],{cwd:dir,encoding:'utf8'})
 git('init','-q');writeFileSync(join(dir,'codigo.txt'),'um\ndois\ntres\nquatro\ncinco\n');git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD').trim()
 writeFileSync(join(dir,'codigo.txt'),'um\nalterado\ntres\nquatro\ncinco\n');git('add','.');git('commit','-qm','head');const head=git('rev-parse','HEAD').trim()
 const patch=git('diff','--unified=1',base,head);const conteudo=git('show',`${head}:codigo.txt`)
 const p={patch,caminho:'codigo.txt',linha:2,headEsperado:head,headAtual:head,conteudoArquivo:conteudo}
 assert.equal(validarAncora(p).ok,true)
 assert.equal(validarAncora({...p,linha:1}).ok,true)
 assert.equal(validarAncora({...p,linha:5}).ok,false)
 assert.equal(validarAncora({...p,patch:patch+'+excesso\n'}).ok,false)
 assert.equal(validarAncora({...p,headAtual:base}).ok,false)
 assert.equal(validarAncora({...p,conteudoArquivo:conteudo.replace('alterado','outro')}).ok,false)
 assert.equal(validarAncora({...p,caminho:'../codigo.txt'}).ok,false)
 assert.equal(validarAncora({...p,patch:patch.replace('+alterado\n','')}).ok,false)
 assert.equal(linhasDoDiff(patch.replace('+alterado\n','')).completo,false)
})
