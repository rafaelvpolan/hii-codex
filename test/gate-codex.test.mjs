import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impressaoDoDiff, conferirGateCodex } from '../motor-core/lib/gate-codex.mjs';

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
});
