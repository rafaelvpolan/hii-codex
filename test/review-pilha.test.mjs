import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { jsoncParaJson } from '../motor-core/lib/texto.mjs'
import { analisarTestesDaPilha, coberturaEmConjunto, execucaoDaPilha, leitorDeGit, especificadoresDe, lerJsonc } from '../skills/hii-review-pr/pilha.mjs'
import { classificar, coberturaDeTestesNaPilha } from '../skills/hii-review-pr/triagem.mjs'

function repo(t) {
 const d=mkdtempSync(join(tmpdir(),'hii-pilha-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 const git=args=>{const r=spawnSync('git',['-c','user.name=Teste','-c','user.email=t@example.invalid',...args],{cwd:d,encoding:'utf8'});return {ok:r.status===0,codigo:r.status,stdout:r.stdout ?? '',stderr:r.stderr ?? ''}}
 git(['init','-q']);mkdirSync(join(d,'pkg','src'),{recursive:true});writeFileSync(join(d,'pkg','src','a.ts'),'export const a = 1\n');git(['add','.']);git(['commit','-qm','a']);git(['update-ref','refs/review/1','HEAD']);const h1=git(['rev-parse','HEAD']).stdout.trim()
 writeFileSync(join(d,'pkg','src','outro.test.ts'),"import { a } from './a'\ntest('a', () => a)\n");git(['add','.']);git(['commit','-qm','b']);git(['update-ref','refs/review/2','HEAD']);const h2=git(['rev-parse','HEAD']).stdout.trim()
 return {git,heads:{1:h1,2:h2}}
}

test('E-227: import entre PRs é evidência e leitor permanece preso ao head confirmado',t=>{
 const r=repo(t), ref=n=>`refs/review/${n}`, leitor=leitorDeGit({git:r.git,ref,head:n=>r.heads[n]})
 const arquivos1=[{path:'pkg/src/a.ts',additions:90,deletions:0}], arquivos2=[{path:'pkg/src/outro.test.ts',additions:10,deletions:0}]
 const tri=(arquivos,diff)=>classificar({titulo:'feature',corpo:'',arquivos,diff})
 const p=[{pr:1,arquivos:arquivos1,triagem:tri(arquivos1,'diff --git a/pkg/src/a.ts b/pkg/src/a.ts\n+++ b/pkg/src/a.ts\n+x')},{pr:2,arquivos:arquivos2,triagem:tri(arquivos2,'diff --git a/pkg/src/outro.test.ts b/pkg/src/outro.test.ts\n+++ b/pkg/src/outro.test.ts\n+x')}]
 const a=analisarTestesDaPilha(p,{leitor});assert.equal(a.arquivos[0].evidencia,'import');assert.equal(a.precisaEmConjunto,true)
 assert.equal(coberturaEmConjunto(p,a).size,0) // import heurístico não dispensa a lente
 r.git(['update-ref','refs/review/2',r.heads[1]])
 assert.match(leitor.ler(2,'pkg/src/outro.test.ts'),/import/)
 const novo=leitorDeGit({git:r.git,ref,head:n=>r.heads[n]});assert.equal(novo.ler(2,'pkg/src/outro.test.ts'),null)
 const semHead=leitorDeGit({git:r.git,ref});assert.equal(semHead.arvore(1),null)
})

test('E-227: CI e ancestralidade exigem head conferido e evidência da abrangência',t=>{
 const r=repo(t), p=[{pr:1},{pr:2}], ref=n=>`refs/review/${n}`, head=n=>r.heads[n]
 const gh=()=>({ok:true,stdout:JSON.stringify([{name:'test',bucket:'pass'}])})
 const o={git:r.git,ref,head,gh,ciHead:r.heads[2]}
 assert.equal(execucaoDaPilha(p,o).suiteCobreAPilha,false)
 assert.equal(execucaoDaPilha(p,{...o,coberturaDaSuite:{verificada:true,head:r.heads[2]}}).suiteCobreAPilha,true)
 assert.equal(execucaoDaPilha(p,{...o,ciHead:r.heads[1]}).ciDoTopo.verde,null)
 assert.equal(execucaoDaPilha(p,{...o,gh:()=>({ok:false,stdout:'[{"name":"test","bucket":"pass"}]'})}).ciDoTopo.verde,null)
 assert.equal(execucaoDaPilha(p,{...o,gh:()=>({ok:true,stdout:'[{"name":"skip","bucket":"skipping"}]'})}).ciDoTopo.verde,false)
 r.git(['update-ref',ref(1),r.heads[2]])
 assert.equal(execucaoDaPilha(p,o).todosAncestrais,false)
})


test('E-227: ordem da pilha prevalece sobre número do PR',()=>{
 const triagem={faixa:'media',lentes:[{id:'testes'}],sinais:{teste:false,desconhecido:false}}
 const pilha=[{pr:20,triagem},{pr:10,triagem}], analise={arquivos:[{pr:20,arquivo:'a.ts',teste:'a.test.ts',prDoTeste:10,evidencia:'nome'}]}
 assert.equal(coberturaEmConjunto(pilha,analise).get(20)[0].pr,10)
 assert.equal(coberturaEmConjunto(pilha,{arquivos:[{...analise.arquivos[0],prDoTeste:20}]}).size,0)
})


test('E-227: texto literal com import não pode dispensar revisão',()=>{
 const falso=especificadoresDe(`const exemplo = "import './a'"`)
 assert.equal(falso.importa.length,0)
 const triagem={faixa:'media',lentes:[{id:'testes'}],sinais:{teste:false,desconhecido:false}}
 const a={arquivos:[{pr:1,arquivo:'a.ts',teste:'b.test.ts',prDoTeste:2,evidencia:'import'}]}
 assert.equal(coberturaEmConjunto([{pr:1,triagem},{pr:2,triagem}],a).size,0)
})


test('E-227: parser ignora literais e tipos e recusa sintaxe inválida',()=>{
 const fonte=["const s = \"import './falso'\"", "const r = /import fake/", "import type { X } from './tipo'", "import { type A, b } from './real'", "export { type X } from './tipo2'", "export { b } from './b'", "vi.mock('./mock')", "const x = require('./cjs')"].join('\n')
 const r=especificadoresDe(fonte)
 assert.deepEqual(r.importa.map(x=>x.spec),['./real','./b','./cjs'])
 assert.deepEqual(r.mockados,['./mock'])
 assert.match(especificadoresDe('import {').erro,/sintaxe/)
})


test('skill copiada carrega o parser do clone configurado', t=>{
 const d=mkdtempSync(join(tmpdir(),'hii-skill-instalada-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 cpSync(new URL('../skills/hii-review-pr/',import.meta.url),join(d,'skill'),{recursive:true})
 const caminho=join(d,'skill','pilha.mjs'), script=`import { especificadoresDe } from ${JSON.stringify(pathToFileURL(caminho).href)}; console.log(JSON.stringify(especificadoresDe("import './a'")))`
 const r=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',env:{...process.env,HII_CODEX_HOME:process.cwd()}})
 assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).importa[0].spec,'./a')
})


test('E-227: análise segue ordem da pilha, inclusive com números decrescentes',t=>{
 const r=repo(t);r.git(['update-ref','refs/review/20',r.heads[1]]);r.git(['update-ref','refs/review/10',r.heads[2]])
 const heads={20:r.heads[1],10:r.heads[2]}, leitor=leitorDeGit({git:r.git,ref:n=>`refs/review/${n}`,head:n=>heads[n]})
 const pilha=[{pr:20,arquivos:[{path:'pkg/src/a.ts'}]},{pr:10,arquivos:[{path:'pkg/src/outro.test.ts'}]}]
 const a=analisarTestesDaPilha(pilha,{leitor})
 assert.deepEqual([a.arquivos[0].evidencia,a.arquivos[0].prDoTeste],['import',10]);assert.equal(a.precisaEmConjunto,true)
 assert.throws(()=>analisarTestesDaPilha([pilha[0],pilha[0]],{leitor}),/únicos/)
})

test('E-227: teste removido não prova existência por nome ou pasta',t=>{
 const r=repo(t), leitor=leitorDeGit({git:r.git,ref:n=>`refs/review/${n}`,head:n=>r.heads[n]})
 const pilha=[{pr:1,arquivos:[{path:'pkg/src/a.ts'}]},{pr:2,arquivos:[{path:'pkg/src/a.test.ts',status:'removed'}]}]
 const a=analisarTestesDaPilha(pilha,{leitor})
 assert.equal(a.arquivos[0].evidencia,'nenhuma');assert.equal(a.precisaEmConjunto,false)
})


test('E-226: teste posterior removido não dispensa lente de testes',()=>{
 const tri={faixa:'media',lentes:[{id:'testes'}],sinais:{teste:false,desconhecido:false}}
 const pilha=[{pr:20,triagem:tri,arquivos:[{path:'pkg/a.ts'}]},{pr:10,triagem:tri,arquivos:[{path:'pkg/a.test.ts',status:'removed'}]}]
 assert.equal(coberturaDeTestesNaPilha(pilha).size,0)
 pilha[1].arquivos[0].status='added';assert.equal(coberturaDeTestesNaPilha(pilha).get(20)[0].pr,10)
 assert.equal(coberturaDeTestesNaPilha(pilha,{cheio:true}).size,0)
 pilha[0].arquivos[0].status='removed';assert.equal(coberturaDeTestesNaPilha(pilha).size,0)
})


test('E-105: JSONC preserva strings e rejeita comentário incompleto',()=>{
 const texto='{"compilerOptions":{"paths":{"@app/*":["./src/*"],"@comma,}":["./p,]"],},},"url":"https://x.test/a/*b*/",}'
 const r=lerJsonc(texto);assert.equal(r.compilerOptions.paths['@comma,}'][0],'./p,]');assert.equal(r.url,'https://x.test/a/*b*/')
 assert.deepEqual(lerJsonc('{"a":1, /* comentário */ }'),{a:1})
 assert.equal(lerJsonc('{"a":1} /* aberto'),null)
 assert.equal(lerJsonc('{"a": 1/* comentário */2}'),null)
})


test('E-105: parser de configurações do núcleo recusa comentários incompletos',()=>{
 assert.throws(()=>jsoncParaJson('{"a":1} /* aberto'),/comentário/)
 assert.throws(()=>JSON.parse(jsoncParaJson('{"a":1/*x*/2}')))
 const r=JSON.parse(jsoncParaJson('{"paths":{"@app/*":["./src/*",]},"url":"https://x/*y*/",}'))
 assert.equal(r.url,'https://x/*y*/');assert.equal(r.paths['@app/*'][0],'./src/*')
})
