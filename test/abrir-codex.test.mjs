import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirExecucaoCodex, fasesAnterioresNaBaseCodex } from '../motor-core/lib/abrir-codex.mjs';
import { lerExecucao, idAtual } from '../motor-core/lib/estado.mjs';

test('abertura fixa commit ou índice sem modificar o índice e protege estado externo', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-abrir-')), repo=join(d,'repo'); mkdirSync(repo);
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME;
 try {
  process.env.MOTOR_HOME=join(d,'estado'); process.env.XDG_CONFIG_HOME=join(d,'config');
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'base\n'); git('add','a.txt');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); const head=git('rev-parse','HEAD');
  writeFileSync(join(repo,'a.txt'),'indice\n'); git('add','a.txt'); const indice=git('write-tree'); const antes=git('diff','--cached');
  writeFileSync(join(repo,'a.txt'),'trabalho\n');
  const aberta=await abrirExecucaoCodex(repo,'implementar tarefa',':indice');
  assert.equal(aberta.baseRef,indice); assert.equal(aberta.baseOrigem,'indice'); assert.equal(aberta.headNaAbertura,head);
  assert.equal(aberta.fasesAnteriores.tem,true); assert.equal(aberta.fasesAnteriores.verificada,true);
  assert.match(aberta.fasesAnteriores.motivo,/índice/); assert.ok(aberta.avisos.some(a=>a.includes('garantias')));
  assert.equal(git('diff','--cached'),antes); assert.equal(idAtual(repo),aberta.id);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'READY');
  const porCommit=await abrirExecucaoCodex(repo,'outra tarefa',head); assert.equal(porCommit.baseRef,head); assert.notEqual(porCommit.id,aberta.id); assert.equal(porCommit.fasesAnteriores.verificada,false); assert.equal(porCommit.fasesAnteriores.tem,true);
  const cli=resolve('bin/hii.mjs'); const porCli=JSON.parse(execFileSync(process.execPath,[cli,'abrir','tarefa via CLI','--sobre',head],{cwd:repo,encoding:'utf8'}));
  assert.equal(porCli.baseRef,head); assert.equal(lerExecucao(repo,porCli.id).estado.objetivo,'tarefa via CLI');
  assert.ok(porCli.avisos.some(a=>a.includes('ramo base')));
  git('checkout','-qb','fatia-1'); git('add','a.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','primeira');
  const fatia1=git('rev-parse','HEAD');
  git('checkout','-qb','fatia-2'); writeFileSync(join(repo,'b.txt'),'segunda\n'); git('add','b.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','segunda');
  git('update-ref','refs/remotes/origin/referencia',head);
  assert.equal((await fasesAnterioresNaBaseCodex(repo,'fatia-1',fatia1,'referencia')).tem,true);
  git('update-ref','refs/remotes/origin/referencia',fatia1);
  assert.equal((await fasesAnterioresNaBaseCodex(repo,'fatia-1',fatia1,'referencia')).tem,false);
  const pilha=await abrirExecucaoCodex(repo,'revisar pilha'); assert.equal(pilha.empilhado.ramo,'fatia-1'); assert.ok(pilha.avisos.some(a=>a.includes('fatia-1')));
  await assert.rejects(()=>abrirExecucaoCodex(repo,'',head),/objetivo/);
  await assert.rejects(()=>abrirExecucaoCodex(repo,'x','--help'),/base inválida/);
  process.env.MOTOR_HOME=join(repo,'estado'); await assert.rejects(()=>abrirExecucaoCodex(repo,'x',head),/fora do checkout/);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  rmSync(d,{recursive:true,force:true});
 }
});
