import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { capturarDiffGate, impressaoDoDiff, prepararGateCodex, conferirGateCodex } from '../motor-core/lib/gate-codex.mjs';

const diff = { nomes: 'M a.js', patch: '+um' };
const ids = ['c-erro'];
const cobertura = { naoVistos: [], parciais: [], producaoNaoVista: [] };
const aprovado = { verdict: 'APPROVED', reason: 'examinado', criterio: '', questions: [] };
const bloqueado = { verdict: 'BLOCKED', reason: 'defeito', criterio: 'c-erro', questions: [] };
function exemplo() {
 const plano = { rotulo: 'rodada-1', impressao: impressaoDoDiff(diff), lotes: [{ indice: 1 }, { indice: 2 }], conjunto: true };
 const resultado = { rotulo: plano.rotulo, impressao: plano.impressao, lotes: [{ indice: 1, ok: true, veredito: aprovado }, { indice: 2, ok: true, veredito: aprovado }], conjunto: { ok: true, veredito: aprovado } };
 return { plano, resultado };
}
test('gate vincula rodada e diff e exige todos os lotes e conjunto', () => {
 const { plano, resultado } = exemplo();
 assert.throws(() => conferirGateCodex(plano, resultado, diff, ids), /cobertura/);
 assert.equal(conferirGateCodex(plano, resultado, diff, ids, cobertura).veredito.verdict, 'APPROVED');
 assert.throws(() => conferirGateCodex(plano, resultado, { ...diff, patch: '+outro' }, ids, cobertura), /diff atual/);
 assert.throws(() => conferirGateCodex(plano, { ...resultado, rotulo: 'outra' }, diff, ids, cobertura), /outra rodada/);
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: resultado.lotes.slice(0, 1) }, diff, ids, cobertura), /todos os lotes/);
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [resultado.lotes[0], resultado.lotes[0]] }, diff, ids, cobertura), /repetido/);
 assert.throws(() => conferirGateCodex(plano, { ...resultado, conjunto: null }, diff, ids, cobertura), /conjunto/);
 assert.throws(() => conferirGateCodex({ ...plano, conjunto: false }, resultado, diff, ids, cobertura), /exige conjunto/);
});
test('gate recusa falha ou resposta inválida e não perde reprovação ou cobertura', () => {
 const { plano, resultado } = exemplo();
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: false, veredito: aprovado }, resultado.lotes[1]] }, diff, ids, cobertura), /resultado válido/);
 assert.throws(() => conferirGateCodex(plano, { ...resultado, conjunto: { ok: true, veredito: {} } }, diff, ids, cobertura), /veredito ausente/);
 const r = conferirGateCodex(plano, { ...resultado, conjunto: { ok: true, veredito: bloqueado } }, diff, ids, cobertura);
 assert.equal(r.veredito.verdict, 'BLOCKED');
 assert.equal(conferirGateCodex(plano, resultado, diff, ids, { naoVistos: ['a.js'], parciais: [], producaoNaoVista: ['a.js'] }).veredito.verdict, 'CONDITIONAL');
 const omitida = conferirGateCodex(plano, resultado, diff, ids, { naoVistos: ['src/a.js'], parciais: [], producaoNaoVista: [] });
 assert.equal(omitida.veredito.verdict, 'CONDITIONAL');
 assert.equal(omitida.veredito.coberturaIncompleta, true);
});


test('preparo gera lotes e cobertura a partir do patch inteiro e recusa conteúdo não reconhecido', () => {
 const patch = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-1\n+2\n' +
  'diff --git a/b.js b/b.js\n--- a/b.js\n+++ b/b.js\n@@ -1 +1 @@\n-1\n+2\n';
 const d = { nomes: 'M a.js\nM b.js', patch };
 const { plano, cobertura: coberturaGerada } = prepararGateCodex(d, { rotulo: 'r', limite: 75, maxLotes: 1 });
 assert.equal(plano.lotes.length, 1);
 assert.deepEqual(coberturaGerada.naoVistos, ['b.js']);
 const resultado = { rotulo: plano.rotulo, impressao: plano.impressao, lotes: [{ indice: 1, ok: true, veredito: aprovado }] };
 assert.equal(conferirGateCodex(plano, resultado, d, ids, coberturaGerada).veredito.coberturaIncompleta, true);
 assert.throws(() => prepararGateCodex({ ...d, patch: 'prefixo\n' + patch }, { rotulo: 'r', limite: 75, maxLotes: 1 }), /não reconhecido/);
 assert.throws(() => prepararGateCodex(d, { rotulo: 'r', limite: 0, maxLotes: 1 }), /parâmetros/);
});


test('captura Git inclui arquivos novos e preserva o índice, e uma edição invalida o pedido', async () => {
 const d = mkdtempSync(join(tmpdir(), 'hii-gate-git-'));
 const git = (...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8' }).trim();
 try {
  git('init', '-q');
  writeFileSync(join(d, 'base.txt'), 'antes\n');
  git('add', 'base.txt'); git('-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  writeFileSync(join(d, 'base.txt'), 'depois\n'); git('add', 'base.txt');
  writeFileSync(join(d, 'novo.txt'), 'novo\n');
  const indice = git('diff', '--cached', '--name-only');
  const diff = await capturarDiffGate(d, base);
  assert.match(diff.patch, /diff --git a\/novo\.txt b\/novo\.txt/);
  assert.match(diff.nomes, /novo\.txt/);
  assert.equal(git('diff', '--cached', '--name-only'), indice);
  const { plano, cobertura: cob } = prepararGateCodex(diff, { rotulo: 'r', limite: 10000, maxLotes: 4 });
  const resultado = { rotulo: 'r', impressao: plano.impressao, lotes: [{ indice: 1, ok: true, veredito: aprovado }] };
  assert.equal(conferirGateCodex(plano, resultado, diff, ids, cob).veredito.verdict, 'APPROVED');
  writeFileSync(join(d, 'novo.txt'), 'alterado\n');
  await assert.rejects(() => capturarDiffGate(d, 'main'), /objeto Git completo/);
  const outro = await capturarDiffGate(d, base);
  assert.throws(() => conferirGateCodex(plano, resultado, outro, ids, cob), /diff atual/);
 } finally { rmSync(d, { recursive: true, force: true }); }
});
