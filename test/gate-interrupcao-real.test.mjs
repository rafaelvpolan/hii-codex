import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { dirDaExecucao, novaExecucao, salvarExecucao, salvarPlano, lerExecucao, pidVivo } from '../motor-core/lib/estado.mjs';
import { recuperarGateInterrompido } from '../motor-core/lib/gate-execucao.mjs';

const pausa = ms => new Promise(r => setTimeout(r, ms));
async function aguardar(consulta, mensagem) {
 for (let i=0;i<300;i++) { const resultado=consulta(); if(resultado) return resultado; await pausa(20); }
 throw new Error(mensagem);
}

test('recuperação aguarda revisor após morte real do processo do motor', { skip:process.platform === 'win32', timeout:20000 }, async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-gate-morte-')), repo=join(d,'repo'), bin=join(d,'codex-falso'), motor=join(d,'motor');
 mkdirSync(repo); const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME; let processo=null, filho=null;
 try {
  process.env.MOTOR_HOME=motor;
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'antes\n'); git('add','a.txt');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); const base=git('rev-parse','HEAD');
  writeFileSync(join(repo,'a.txt'),'depois\n');
  writeFileSync(bin,"#!/usr/bin/env node\nprocess.stdin.resume();setInterval(()=>{},1000)\n"); chmodSync(bin,0o755);
  const dir=dirDaExecucao(repo,'morte'), estado=novaExecucao({id:'morte',repoRaiz:repo,repo:'teste/repo',base,objetivo:'revisar'});
  estado.status='EXECUTED'; const plano=salvarPlano(dir,{objetivo:estado.objetivo},1); estado.planoRevisao=1; estado.planoHash=plano.hash; salvarExecucao(dir,estado);
  processo=spawn(process.execPath,[resolve('bin/hii.mjs'),'gate','--execucao','morte'],{cwd:repo,env:{...process.env,HII_CODEX_BIN:bin},stdio:'ignore'});
  const encerrado = new Promise(r=>processo.once('exit',r));
  filho=await aguardar(()=>{
   const t=lerExecucao(repo,'morte').estado.gateTentativaAtual;
   if (!t?.diario) return null;
   try { return readFileSync(join(dir,t.diario),'utf8').split('\n').filter(Boolean).map(JSON.parse).find(e=>e.evento==='processo')?.pid ?? null; } catch { return null; }
  },'processo do revisor não foi registrado');
  processo.kill('SIGKILL'); await encerrado;
  await assert.rejects(()=>recuperarGateInterrompido({raiz:repo,id:'morte'}),/ainda está ativo/);
  process.kill(-filho,'SIGKILL');
  await aguardar(()=>!pidVivo(filho),'processo do revisor não encerrou');
  assert.equal((await recuperarGateInterrompido({raiz:repo,id:'morte'})).estado,'interrompida');
  filho=null;
 } finally {
  if(processo && processo.exitCode===null && processo.signalCode===null) processo.kill('SIGKILL');
  if(filho) { try { process.kill(-filho,'SIGKILL'); } catch {} }
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  rmSync(d,{recursive:true,force:true});
 }
});
