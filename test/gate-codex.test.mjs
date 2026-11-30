import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { capturarDiffGate, executarGateCodex, impressaoDoDiff, prepararGateCodex, conferirGateCodex, planoDeLentesCodex, contextoDosContratosGate } from '../motor-core/lib/gate-codex.mjs';

const diff = { nomes: 'M a.js', patch: '+um' };
const ids = ['c-erro'];
const cobertura = { naoVistos: [], parciais: [], producaoNaoVista: [] };
const aprovado = { verdict: 'APPROVED', reason: 'examinado', criterio: '', questions: [] };
const bloqueado = { verdict: 'BLOCKED', reason: 'defeito', criterio: 'c-erro', questions: [] };
function exemplo() {
 const plano = { rotulo: 'rodada-1', impressao: impressaoDoDiff(diff), lotes: [{ indice: 1 }, { indice: 2 }], conjunto: true, cobertura: structuredClone(cobertura) };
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
 for (const ruim of [{ ...aprovado, reason: {} }, { ...aprovado, questions: 'nada' }, { ...aprovado, questions: [{ q: 'x', opcoes: [1] }] }, { ...aprovado, extra: true }])
  assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: ruim }, resultado.lotes[1]] }, diff, ids, cobertura), /formato/);
 const longo = { ...aprovado, reason: 'texto '.repeat(50) + '[c-erro] permite perda de dados' };
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: longo }, resultado.lotes[1]] }, diff, ids, cobertura), /aprovação contradiz/);
 const condicional = { ...longo, verdict: 'CONDITIONAL' };
 assert.match(conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: condicional }, resultado.lotes[1]] }, diff, ids, cobertura).veredito.reason, /\[c-erro\]/);
 const contraditorio = { ...aprovado, reason: '[c-erro] permite perda de dados' };
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: contraditorio }, resultado.lotes[1]] }, diff, ids, cobertura), /aprovação contradiz/);
 const benigno = { ...aprovado, reason: '[c-erro] sem achado' };
 assert.equal(conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: benigno }, resultado.lotes[1]] }, diff, ids, cobertura).veredito.verdict, 'APPROVED');
 assert.throws(() => conferirGateCodex(plano, { ...resultado, lotes: [{ indice: 1, ok: true, veredito: { ...aprovado, criterio: 'c-desconhecido' } }, resultado.lotes[1]] }, diff, ids, cobertura), /critério desconhecido/);
 const r = conferirGateCodex(plano, { ...resultado, conjunto: { ok: true, veredito: bloqueado } }, diff, ids, cobertura);
 assert.equal(r.veredito.verdict, 'BLOCKED');
 const naoVisto = { naoVistos: ['a.js'], parciais: [], producaoNaoVista: ['a.js'] };
 assert.equal(conferirGateCodex({ ...plano, cobertura: naoVisto }, resultado, diff, ids, naoVisto).veredito.verdict, 'CONDITIONAL');
 const fora = { naoVistos: ['src/a.js'], parciais: [], producaoNaoVista: [] };
 const omitida = conferirGateCodex({ ...plano, cobertura: fora }, resultado, diff, ids, fora);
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
 assert.throws(() => conferirGateCodex(plano, resultado, d, ids, cobertura), /cobertura diverge/);
 coberturaGerada.naoVistos.length = 0;
 assert.deepEqual(plano.cobertura.naoVistos, ['b.js']);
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


test('gate identifica caminhos especiais do Git sem perder gatilhos de lentes', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-gate-nomes-'));
 const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'}).trim();
 try {
  git('init','-q'); writeFileSync(join(d,'base.txt'),'base\n'); git('add','.');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); const base=git('rev-parse','HEAD');
  const nomes=['a b.txt','ação.txt','auth\nsegredo.js','tab\tarquivo.txt'];
  for(const nome of nomes) writeFileSync(join(d,nome),'conteúdo\n');
  const diff=await capturarDiffGate(d,base), {plano}=prepararGateCodex(diff,{rotulo:'r',limite:10000,maxLotes:4});
  assert.deepEqual([...diff.arquivos].sort(),[...nomes].sort());
  assert.deepEqual(plano.lotes.flatMap(l=>l.arquivos).sort(),[...nomes].sort());
  assert.ok(planoDeLentesCodex(d,diff).alvos.some(a=>a.lente.id==='seguranca'));
  assert.throws(()=>prepararGateCodex({...diff,arquivos:diff.arquivos.slice(1)},{rotulo:'r',limite:10000,maxLotes:4}),/divergem/);
  git('config','core.quotePath','false'); git('mv','base.txt','nome novo.txt');
  const renomeado=await capturarDiffGate(d,base), outro=prepararGateCodex(renomeado,{rotulo:'r',limite:10000,maxLotes:4});
  assert.deepEqual(outro.plano.lotes.flatMap(l=>l.arquivos).sort(),[...nomes,'base.txt','nome novo.txt'].sort());
 } finally {rmSync(d,{recursive:true,force:true})}
});

test('gate despacha Codex read-only e recusa mudança do checkout durante a revisão', async () => {
 const d = mkdtempSync(join(tmpdir(), 'hii-gate-ciclo-'));
 const repo = join(d, 'repo'), logs = join(d, 'logs'), bin = join(d, 'codex-falso');
 const { mkdirSync } = await import('node:fs');
 mkdirSync(repo); mkdirSync(logs);
 const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
 const anterior = process.env.HII_CODEX_BIN, mutar = process.env.HII_TEST_GATE_MUTAR, capturaAnterior=process.env.HII_TEST_GATE_CAPTURA;
 try {
  git('init', '-q'); writeFileSync(join(repo, 'a.txt'), 'antes\n'); git('add', 'a.txt');
  git('-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD'); writeFileSync(join(repo, 'a.txt'), 'depois\n');
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs');let entrada='';process.stdin.setEncoding('utf8');process.stdin.on('data',x=>entrada+=x);process.stdin.on('end',()=>{if(process.env.HII_TEST_GATE_CAPTURA)fs.appendFileSync(process.env.HII_TEST_GATE_CAPTURA,entrada+'\\n--PEDIDO--\\n');if(process.env.HII_TEST_GATE_MUTAR)fs.writeFileSync(process.env.HII_TEST_GATE_MUTAR,'mudou\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);
  chmodSync(bin, 0o755); process.env.HII_CODEX_BIN = bin;
  const req = { raiz: repo, base, objetivo: 'revisar alteração', spec: { id: 'revisor', perfil: { effort: 'low' } }, dirLog: logs, rotulo: 'rodada', limite: 10000, maxLotes: 2 };
  const r = await executarGateCodex(req);
  assert.equal(r.veredito.verdict, 'APPROVED'); assert.equal(r.despachos.length, 1); assert.equal(r.despachos[0].usage.input_tokens, 2);
  await assert.rejects(() => executarGateCodex({ ...req, dirLog: repo }), /fora do checkout/);
  writeFileSync(join(repo, 'b.txt'), 'outro arquivo\n');
  const captura=join(d,'pedidos.txt');process.env.HII_TEST_GATE_CAPTURA=captura;
  const dois = await executarGateCodex({ ...req, limite: 100, maxLotes: 4, alertas:['ALERTA TESTE DE IMPORT'] });
  const pedidos=readFileSync(captura,'utf8').split('--PEDIDO--').filter(x=>x.trim());assert.equal(pedidos.length,3);assert.ok(pedidos.every(p=>p.includes('ALERTA TESTE DE IMPORT')));delete process.env.HII_TEST_GATE_CAPTURA;
  assert.equal(dois.despachos.length, 2); assert.equal(dois.despachoConjunto.veredito.verdict, 'APPROVED');
  assert.equal(dois.conjunto.verdict, 'APPROVED');
  writeFileSync(join(repo, 'auth\nsegredo.js'), 'export const auth = true\n');
  const comLentes = await executarGateCodex({ ...req, limite: 200, maxLotes: 4, multiplasLentes: true });
  assert.deepEqual(comLentes.lentes, ['qualidade', 'seguranca', 'arquitetura']);
  assert.equal(comLentes.despachos.length, comLentes.lotes.length * 3);
  assert.ok(comLentes.lotes.every(l => comLentes.lentes.every(id => comLentes.despachos.some(d => d.indice === l.indice && d.lente === id))));
  assert.equal(comLentes.veredito.verdict, 'APPROVED');
  const binAprovador = readFileSync(bin, 'utf8');
  const resposta = "JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})";
  assert.ok(binAprovador.includes(resposta));
  writeFileSync(bin, binAprovador.replace(resposta, "JSON.stringify(entrada.includes('LENTE de revisao read-only: seguranca') ? {verdict:'BLOCKED',reason:'[c-erro] acesso sem autorização',criterio:'c-erro',questions:[]} : {verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})"));
  const bloqueadoPorLente = await executarGateCodex({ ...req, limite: 200, maxLotes: 4, multiplasLentes: true });
  assert.equal(bloqueadoPorLente.veredito.verdict, 'BLOCKED');
  assert.match(bloqueadoPorLente.veredito.reason, /acesso sem autorização/);
  assert.ok(bloqueadoPorLente.despachos.some(d => d.lente === 'seguranca' && d.veredito.verdict === 'BLOCKED'));
  writeFileSync(bin, binAprovador);
  rmSync(join(repo, 'auth\nsegredo.js'));
  // E-010: um lote mudo após outro válido nunca produz consolidação aprovada.
  const codigoOriginal = readFileSync(bin, 'utf8'), contador = join(d, 'chamadas');
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs'), p=${JSON.stringify(contador)};let n=fs.existsSync(p)?Number(fs.readFileSync(p,'utf8')):0;fs.writeFileSync(p,String(++n));process.stdin.resume();process.stdin.on('end',()=>{if(n===1){console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))}else process.exitCode=1})\n`);
  await assert.rejects(() => executarGateCodex({ ...req, limite: 100, maxLotes: 4, multiplasLentes: true }), /despacho lote-1-arquitetura falhou/);
  assert.equal(readFileSync(contador, 'utf8'), '2');
  writeFileSync(bin, codigoOriginal);
  process.env.HII_TEST_GATE_MUTAR = join(repo, 'a.txt');
  await assert.rejects(() => executarGateCodex(req), /árvore mudou/);
 } finally {
  if (anterior === undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN = anterior;
  if (mutar === undefined) delete process.env.HII_TEST_GATE_MUTAR; else process.env.HII_TEST_GATE_MUTAR = mutar;
  if (capturaAnterior === undefined) delete process.env.HII_TEST_GATE_CAPTURA; else process.env.HII_TEST_GATE_CAPTURA = capturaAnterior;
  rmSync(d, { recursive: true, force: true });
 }
});


test('contexto do consumidor usa somente blobs regulares da árvore e recusa caminhos externos',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-contrato-gate-')),git=(...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim();
 try {
  git('init','-q');writeFileSync(join(d,'consumer.js'),"const idioma='pt';\n");git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  const commit=git('rev-parse','HEAD'), arvore=git('write-tree'), plano={contratos:[{consumidor:'tela',arquivos:['consumer.js'],campos:[{nome:'idioma'}],teste:'t'}]};
  const inicial=await contextoDosContratosGate(d,plano,arvore);assert.match(inicial.texto,/idioma/);assert.match(inicial.texto,/não confiáveis/);
  writeFileSync(join(d,'consumer.js'),"const idioma='en';\n");assert.equal((await contextoDosContratosGate(d,plano,arvore)).hash,inicial.hash);
  const referenciado={contratos:[{...plano.contratos[0],arquivos:[`ref:${commit}:consumer.js`]}]};
  const fixo=await contextoDosContratosGate(d,referenciado,arvore);assert.match(fixo.texto,/idioma/);assert.match(fixo.texto,new RegExp(commit));
  git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','nova versão');
  assert.equal((await contextoDosContratosGate(d,referenciado,git('write-tree'))).hash,fixo.hash);
  for(const caminho of ['../fora.js','ref:main:consumer.js','ausente.js']) {
   await assert.rejects(()=>contextoDosContratosGate(d,{contratos:[{...plano.contratos[0],arquivos:[caminho]}]},arvore));
  }
 } finally {rmSync(d,{recursive:true,force:true});}
});
