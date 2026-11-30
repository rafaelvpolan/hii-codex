import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirDaExecucao, novaExecucao, salvarExecucao, salvarPlano } from '../motor-core/lib/estado.mjs';
const cli = resolve('bin/hii.mjs');

test('CLI executa revisão isolada e recusa argumentos inválidos', () => {
 const d = mkdtempSync(join(tmpdir(), 'hii-cli-gate-'));
 const motorAnterior = process.env.MOTOR_HOME; process.env.MOTOR_HOME = join(d, 'motor');
 const repo = join(d, 'repo'), bin = join(d, 'codex-falso'); mkdirSync(repo);
 const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
 try {
  git('init', '-q'); writeFileSync(join(repo, 'a.txt'), 'antes\n'); git('add', 'a.txt');
  git('-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD'); writeFileSync(join(repo, 'a.txt'), 'depois\n');
  writeFileSync(bin, `#!/usr/bin/env node\nprocess.stdin.resume();process.stdin.on('end',()=>{if(process.env.HII_TEST_GATE_FAIL){console.log(JSON.stringify({type:'error',message:'modelo indisponível'}));process.exitCode=1;return}console.log(JSON.stringify({type:'thread.started',thread_id:'sessao-simulada'}));console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:process.env.HII_TEST_ACHADO||'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin, 0o755);
  const env = { ...process.env, HII_CODEX_BIN: bin, HII_CODEX_MODEL: 'gpt-6.2-sol' };
  const resultado = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'avaliar mudança'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(resultado.status, 0, resultado.stderr);
  const saida = JSON.parse(resultado.stdout); assert.equal(saida.veredito.verdict, 'APPROVED'); assert.match(saida.aviso, /não é aval humano/);
  assert.equal(saida.despachos.length, 1); assert.match(saida.arvore, /^[a-f0-9]{40,64}$/);
  assert.equal(saida.despachos[0].modeloSolicitado, 'gpt-6.2-sol');
  assert.equal(saida.despachos[0].sessionId, 'sessao-simulada');
  assert.equal(saida.custoDosDespachos.valorUsd, '0.000014');
  assert.equal(saida.custoDosDespachos.tipo, 'equivalente_api_padrao_despachos');
  assert.deepEqual(JSON.parse(readFileSync(saida.registro, 'utf8')), saida);
  rmSync(saida.logs, { recursive: true, force: true });
  const achado = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'avaliar'], { cwd: repo, env: { ...env, HII_TEST_ACHADO: 'c-erro' }, encoding: 'utf8' });
  assert.equal(achado.status, 1, achado.stderr); const saidaAchado = JSON.parse(achado.stdout);
  assert.notEqual(saidaAchado.decisao.acao, 'seguir'); rmSync(saidaAchado.logs, { recursive: true, force: true });
  const falha = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'avaliar'], { cwd: repo, env: { ...env, HII_TEST_GATE_FAIL: '1' }, encoding: 'utf8' });
  assert.equal(falha.status, 2); assert.match(falha.stderr, /modelo indisponível/);
  const logFalha = falha.stderr.match(/log: (.+)/)?.[1]; assert.ok(logFalha); assert.ok(readFileSync(logFalha, 'utf8')); rmSync(dirname(logFalha), { recursive: true, force: true });
  const dirExec = dirDaExecucao(repo, 'exec1');
  const estado = novaExecucao({ id: 'exec1', repoRaiz: repo, repo: 'teste/repo', base, objetivo: 'avaliar mudança' });
  const plano = salvarPlano(dirExec, { objetivo: estado.objetivo }, 1);
  estado.planoRevisao = 1; estado.planoHash = plano.hash; estado.status = 'EXECUTED'; salvarExecucao(dirExec, estado);
  const envExec = { ...env, MOTOR_HOME: process.env.MOTOR_HOME };
  const exec = spawnSync(process.execPath, [cli, 'gate', '--execucao', 'exec1'], { cwd: repo, env: envExec, encoding: 'utf8' });
  assert.equal(exec.status,2);assert.match(exec.stderr,/evidência aprovada e vigente/);
  const verificar = () => spawnSync(process.execPath, [cli, 'gate', '--verificar', 'exec1'], { cwd: repo, env: envExec, encoding: 'utf8' });
  const naoVigente=verificar();assert.equal(naoVigente.status,1);assert.equal(JSON.parse(naoVigente.stdout).vigente,false);
  const invalido = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'x', '--extra'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(invalido.status, 2); assert.match(invalido.stderr, /uso: gate/);
 } finally { if (motorAnterior === undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME = motorAnterior; rmSync(d, { recursive: true, force: true }); }
});
