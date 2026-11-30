import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fasesAplicaveis, avaliarQuando, lerCadeia, contextoDaCadeia } from '../motor-core/lib/cadeia.mjs'
import { candidatasDaFase, vigenciaDasCandidatas, candidataTemProvaVermelha } from '../motor-core/lib/fases-codex.mjs'
test('fase aplicável não desaparece quando especialista não existe',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-cadeia-'));mkdirSync(join(d,'.motor'))
 writeFileSync(join(d,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'verificar',rotulo:'Verificar',quando:'sempre',especialista:'inexistente'}]}))
 assert.throws(()=>fasesAplicaveis({arquivos:[],titulo:''},d),/especialista inexistente/)
})
test('condição sempre permanece aplicável',()=>{
 assert.equal(avaliarQuando('sempre',{},{}).vale,true)
})


test('condições inválidas ou gatilho sem especialista não escondem fases',()=>{
 for(const c of ['desconhecida','sempre+','diff-maior-que:-1','gatilho:ausente']) assert.throws(()=>avaliarQuando(c,{arquivos:[]},{especialistas:[]}),/inválida|desconhecida|inexistente/)
 assert.throws(()=>avaliarQuando(['sempre','desconhecida'],{arquivos:[]},{especialistas:[]}),/desconhecida/)
})


test('recusa fases com identificador duplicado',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-fases-'));mkdirSync(join(d,'.motor'))
 const fase={id:'mesma',rotulo:'Fase',quando:'sempre',papel:'implementador'}
 writeFileSync(join(d,'.motor','cadeia.json'),JSON.stringify({fases:[fase,{...fase,rotulo:'Outra'}]}))
 assert.throws(()=>lerCadeia(d),/duplicado/)
})


test('contexto de fases preserva nomes especiais e conta o diff real', async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-cadeia-nomes-'));
 const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'}).trim();
 try {
  git('init','-q');writeFileSync(join(d,'base.txt'),'base\n');git('add','.');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');const base=git('rev-parse','HEAD');
  mkdirSync(join(d,'src'));const nome='src/ação\n login.ts';writeFileSync(join(d,nome),'um\ndois\n');
  const contexto=await contextoDaCadeia(d,base,'ajuste');
  assert.equal(contexto.erro,undefined);assert.deepEqual(contexto.arquivos,[nome]);assert.equal(contexto.linhas,2);
  assert.equal(avaliarQuando('diff-toca-codigo',contexto,{}).vale,true);
  assert.equal(avaliarQuando('diff-maior-que:1',contexto,{}).vale,true);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('E-011: candidatas de Construir consideram qualquer escritor e excluem leitura',()=>{
 const elenco={especialistas:[{id:'dumont',escopo:'escreve'},{id:'vital',escopo:'escreve'},{id:'martins',escopo:'read-only'}]}
 const ms=[{id:'a',agente:'dumont'},{id:'b',agente:'vital'},{id:'c',agente:'martins'},{id:'d',agente:'vital',escopo:'read-only'}]
 const construir={fase:{id:'construir',papel:'implementador'},especialistas:[{id:'dumont'}]}
 assert.deepEqual(candidatasDaFase(construir,ms,elenco).map(m=>m.id),['a','b'])
 const provar={fase:{id:'provar',especialista:'vital'},especialistas:[{id:'vital'}]}
 assert.deepEqual(candidatasDaFase(provar,ms,elenco).map(m=>m.id),['b','d'])
 const outra={fase:{id:'especifica',papel:'auditor'},especialistas:[{id:'martins'}]}
 assert.deepEqual(candidatasDaFase(outra,[...ms,{id:'e',agente:'vital',fase:'especifica'}],elenco).map(m=>m.id),['e'])
 assert.deepEqual(candidatasDaFase(outra,ms,elenco).map(m=>m.id),['c'])
})


test('E-041: diagnóstico identifica registros de candidatos defasados sem certificar fase',()=>{
 const fase={fase:{revalidarSe:'fingerprint-mudou'}}
 const candidatas=[{id:'seguranca'}], atual='arvore-atual'
 assert.equal(vigenciaDasCandidatas(fase,candidatas,{feitas:[],tentativas:[]},atual).estado,'sem-candidata-concluida')
 const checkpoint={feitas:['seguranca'],tentativas:[{microtask:'seguranca',estado:'concluida',fingerprintDoFecho:'arvore-antiga'}]}
 assert.equal(vigenciaDasCandidatas(fase,candidatas,checkpoint,atual).estado,'reauditoria-necessaria')
 checkpoint.tentativas[0].fingerprintDoFecho=atual
 assert.equal(vigenciaDasCandidatas(fase,candidatas,checkpoint,atual).estado,'registro-na-arvore-atual')
 delete checkpoint.tentativas[0].fingerprintDoFecho
 assert.equal(vigenciaDasCandidatas(fase,candidatas,checkpoint,atual).estado,'indeterminada')
 checkpoint.tentativas[0]={microtask:'seguranca',estado:'concluida',tipo:'leitura',fingerprint:atual}
 assert.equal(vigenciaDasCandidatas(fase,candidatas,checkpoint,atual).estado,'registro-na-arvore-atual')
 assert.equal(vigenciaDasCandidatas({fase:{}},candidatas,checkpoint,atual),null)
})


test('contexto inclui código versionado sob node_modules ao selecionar fases',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-cadeia-deps-'));
 const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'}).trim();
 try {
  git('init','-q');mkdirSync(join(d,'node_modules','pacote'),{recursive:true});
  const nome='node_modules/pacote/index.js';writeFileSync(join(d,nome),'um\n');git('add','.');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');const base=git('rev-parse','HEAD');
  writeFileSync(join(d,nome),'dois\n');const contexto=await contextoDaCadeia(d,base,'ajuste');
  assert.equal(contexto.erro,undefined);assert.deepEqual(contexto.arquivos,[nome]);assert.equal(contexto.linhas,2);
  assert.equal(avaliarQuando('diff-toca-codigo',contexto,{}).vale,true);
  assert.equal(avaliarQuando('sem-diff',contexto,{}).vale,false);
 } finally {rmSync(d,{recursive:true,force:true});}
});


test('vigência de Provar considera só candidata com prova vermelha no plano atual',()=>{
 const estado={planoHash:'p',checkpoint:{feitas:['a','b'],tentativas:[{id:'1',microtask:'a',estado:'concluida',tipo:'leitura',planoHash:'p',fingerprint:'nova'},{id:'2',microtask:'b',estado:'concluida',tipo:'leitura',planoHash:'p',fingerprint:'antiga',exigeVermelho:true,provaVermelho:{ok:true}}]},vermelho:[{microtask:'b',planoHash:'p'}]};
 const ms=[{id:'a'},{id:'b'}], fase={fase:{id:'provar',revalidarSe:'fingerprint-mudou'}};
 const elegiveis=ms.filter(m=>candidataTemProvaVermelha(m.id,estado));assert.deepEqual(elegiveis.map(m=>m.id),['b']);
 assert.equal(vigenciaDasCandidatas(fase,ms,estado.checkpoint,'nova','p').estado,'registro-na-arvore-atual');
 assert.equal(vigenciaDasCandidatas(fase,elegiveis,estado.checkpoint,'nova','p').estado,'reauditoria-necessaria');
 estado.vermelho[0].planoHash='outro';assert.equal(candidataTemProvaVermelha('b',estado),false);
});
