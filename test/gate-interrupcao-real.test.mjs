import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { dirDaExecucao, novaExecucao, salvarExecucao, salvarPlano, lerExecucao, pidVivo } from '../motor-core/lib/estado.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado } from '../motor-core/lib/plano-codex.mjs';
import { despacharMicrotaskIsolada, integrarPropostaCodex, revisarMicrotaskAplicada, concluirMicrotaskCodex } from '../motor-core/lib/despacho-codex.mjs';
import { coletarEvidenciaCodex } from '../motor-core/lib/evidencia-codex.mjs';
import { recuperarGateInterrompido } from '../motor-core/lib/gate-execucao.mjs';

const pausa = ms => new Promise(r => setTimeout(r, ms));
async function aguardar(consulta, mensagem) {
 for (let i=0;i<750;i++) { const resultado=consulta(); if(resultado) return resultado; await pausa(20); }
 throw new Error(mensagem);
}

test('recuperação aguarda revisor após morte real do processo do motor', { skip:process.platform === 'win32', timeout:40000 }, async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-gate-morte-')), repo=join(d,'repo'), bin=join(d,'codex-falso'), motor=join(d,'motor');
 mkdirSync(repo); const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME, codex=process.env.HII_CODEX_BIN; let processo=null, filho=null;
 try {
  process.env.MOTOR_HOME=motor;process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const frase='frase longa apenas para teste',frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'antes\n'); git('add','a.txt');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); const base=git('rev-parse','HEAD');
  git('checkout','-qb','trabalho');
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.argv.includes('read-only'))console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}));else{fs.writeFileSync('a.txt','depois\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const aberta=await abrirExecucaoCodex(repo,'revisar',base),id=aberta.id,dir=dirDaExecucao(repo,id),estado=lerExecucao(repo,id).estado;
  const plano={versao:1,id,sessaoId:id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'check',descricao:'verifica',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'editar',instrucao:'alterar arquivo',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['check']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'nenhuma garantia afetada'};
  const draft=await registrarRascunhoCodex({raiz:repo,id,plano});await aprovarRascunhoAssinado({raiz:repo,id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  const logs=join(d,'logs');mkdirSync(logs);const req={raiz:repo,id,dirLog:logs};
  await despacharMicrotaskIsolada(req);await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);assert.equal((await coletarEvidenciaCodex(req)).aprovado,true);
  writeFileSync(bin,"#!/usr/bin/env node\nprocess.stdin.resume();setInterval(()=>{},1000)\n");chmodSync(bin,0o755);
  processo=spawn(process.execPath,[resolve('bin/hii.mjs'),'gate','--execucao',id],{cwd:repo,env:{...process.env,HII_CODEX_BIN:bin},stdio:'ignore'});
  const encerrado = new Promise(r=>processo.once('exit',r));
  filho=await aguardar(()=>{
   const t=lerExecucao(repo,id).estado.gateTentativaAtual;
   if (!t?.diario) return null;
   try { return readFileSync(join(dir,t.diario),'utf8').split('\n').filter(Boolean).map(JSON.parse).find(e=>e.evento==='processo')?.pid ?? null; } catch { return null; }
  },'processo do revisor não foi registrado');
  processo.kill('SIGKILL'); await encerrado;
  await assert.rejects(()=>recuperarGateInterrompido({raiz:repo,id}),/ainda está ativo/);
  process.kill(-filho,'SIGKILL');
  await aguardar(()=>!pidVivo(filho),'processo do revisor não encerrou');
  assert.equal((await recuperarGateInterrompido({raiz:repo,id})).estado,'interrompida');
  filho=null;
 } finally {
  if(processo && processo.exitCode===null && processo.signalCode===null) processo.kill('SIGKILL');
  if(filho) { try { process.kill(-filho,'SIGKILL'); } catch {} }
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  if(codex===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=codex;
  rmSync(d,{recursive:true,force:true});
 }
});
