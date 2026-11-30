import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
const cli = resolve('bin/hii.mjs');

test('CLI executa revisão isolada e recusa argumentos inválidos', () => {
 const d = mkdtempSync(join(tmpdir(), 'hii-cli-gate-'));
 const repo = join(d, 'repo'), bin = join(d, 'codex-falso'); mkdirSync(repo);
 const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
 try {
  git('init', '-q'); writeFileSync(join(repo, 'a.txt'), 'antes\n'); git('add', 'a.txt');
  git('-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD'); writeFileSync(join(repo, 'a.txt'), 'depois\n');
  writeFileSync(bin, `#!/usr/bin/env node\nprocess.stdin.resume();process.stdin.on('end',()=>{console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:process.env.HII_TEST_ACHADO||'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin, 0o755);
  const env = { ...process.env, HII_CODEX_BIN: bin };
  const resultado = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'avaliar mudança'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(resultado.status, 0, resultado.stderr);
  const saida = JSON.parse(resultado.stdout); assert.equal(saida.veredito.verdict, 'APPROVED'); assert.match(saida.aviso, /não é aval humano/);
  assert.equal(saida.despachos.length, 1); assert.match(saida.arvore, /^[a-f0-9]{40,64}$/);
  assert.deepEqual(JSON.parse(readFileSync(saida.registro, 'utf8')), saida);
  rmSync(saida.logs, { recursive: true, force: true });
  const achado = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'avaliar'], { cwd: repo, env: { ...env, HII_TEST_ACHADO: 'c-erro' }, encoding: 'utf8' });
  assert.equal(achado.status, 1, achado.stderr); const saidaAchado = JSON.parse(achado.stdout);
  assert.notEqual(saidaAchado.decisao.acao, 'seguir'); rmSync(saidaAchado.logs, { recursive: true, force: true });
  const invalido = spawnSync(process.execPath, [cli, 'gate', '--base', base, '--objetivo', 'x', '--extra'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(invalido.status, 2); assert.match(invalido.stderr, /uso: gate/);
 } finally { rmSync(d, { recursive: true, force: true }); }
});
