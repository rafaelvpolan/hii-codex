import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { dirDaExecucao, lerExecucao, salvarExecucao } from '../motor-core/lib/estado.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado } from '../motor-core/lib/plano-codex.mjs';
import { despacharMicrotaskIsolada, integrarPropostaCodex, revisarMicrotaskAplicada, concluirMicrotaskCodex } from '../motor-core/lib/despacho-codex.mjs';

for (const vacuo of [false,true]) test(`refazer vermelho isolado ${vacuo?'recusa teste vacuo':'preserva prova antes do código'}`, async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-refazer-codex-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN','HII_REF_WRITER','HII_REF_VACUO'].map(k=>[k,process.env[k]]));
 const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();const frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const respostas=[frase,frase];await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q');writeFileSync(join(repo,'a.js'),'module.exports=n=>n;\n');git('add','a.js');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'testes',descricao:'teste',obrigatorio:true,comando:{binario:process.execPath,argumentos:['--test','a.test.cjs'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'provar',titulo:'teste',instrucao:'testar',agente:'chagas',dependeDe:[],arquivos:['a.test.cjs'],criterios:['testes']},{id:'codigo',titulo:'implementar',instrucao:'codificar',agente:'dumont',dependeDe:['provar'],arquivos:['a.js','a.test.cjs'],criterios:['testes']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.argv.includes('read-only')){console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}))}else{const t=process.env.HII_REF_WRITER?(process.env.HII_REF_VACUO?"assert.equal(1,1)":"assert.equal(f(2),4);assert.equal(f(3),6)"):"assert.equal(f(2),4)";if(process.env.HII_REF_WRITER)fs.writeFileSync('a.js','module.exports=n=>n*2;\\n');fs.writeFileSync('a.test.cjs',"const {test}=require('node:test');const assert=require('node:assert/strict');const f=require('./a');test('resultado',()=>{"+t+"});\\n");console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};await despacharMicrotaskIsolada(req);await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
  process.env.HII_REF_WRITER='1';if(vacuo)process.env.HII_REF_VACUO='1';await despacharMicrotaskIsolada(req);delete process.env.HII_REF_WRITER;delete process.env.HII_REF_VACUO;
  await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await assert.rejects(()=>concluirMicrotaskCodex(req),/testes do vermelho mudaram/);
  const antes=JSON.stringify(lerExecucao(repo,aberta.id).estado),codigo=readFileSync(join(repo,'a.js'),'utf8'),arquivo=readFileSync(join(repo,'a.test.cjs'),'utf8');
  const chamar=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'vermelho','--refazer',aberta.id,'--microtask','provar'],{cwd:repo,encoding:'utf8'});
  const reprovada=lerExecucao(repo,aberta.id).estado;reprovada.checkpoint.tentativas.at(-1).revisao.veredito.verdict='BLOCKED';salvarExecucao(dirDaExecucao(repo,aberta.id),reprovada);
  const semReparo=chamar();assert.equal(semReparo.status,2);assert.match(semReparo.stderr,/exige reparo/);
  reprovada.checkpoint.tentativas.at(-1).revisao.veredito.verdict='APPROVED';salvarExecucao(dirDaExecucao(repo,aberta.id),reprovada);
  writeFileSync(join(repo,'a.js'),'externo\n');const fora=chamar();assert.equal(fora.status,2);assert.match(fora.stderr,/árvore difere/);writeFileSync(join(repo,'a.js'),codigo);
  const cli=chamar();
  assert.equal(readFileSync(join(repo,'a.js'),'utf8'),codigo);assert.equal(readFileSync(join(repo,'a.test.cjs'),'utf8'),arquivo);
  if(vacuo){assert.equal(cli.status,2);assert.match(cli.stderr,/refazer recusado/);assert.equal(JSON.stringify(lerExecucao(repo,aberta.id).estado),antes);}
  else {assert.equal(cli.status,0,cli.stderr);const r=JSON.parse(cli.stdout);assert.equal(r.refeito,true);assert.equal(r.revisaoNecessaria,true);assert.notEqual(r.comandos[0].exitCode,0);
   const salvo=lerExecucao(repo,aberta.id).estado;assert.equal(salvo.historicoVermelho.length,1);assert.equal(salvo.checkpoint.tentativas.at(-1).revisao,null);
   const novamente=chamar();assert.equal(novamente.status,0,novamente.stderr);assert.notEqual(JSON.parse(novamente.stdout).comandos[0].exitCode,0);assert.equal(lerExecucao(repo,aberta.id).estado.historicoVermelho.length,2);
   await assert.rejects(()=>concluirMicrotaskCodex(req),/revisão da microtask/);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
   assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,['provar','codigo']);}
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});
