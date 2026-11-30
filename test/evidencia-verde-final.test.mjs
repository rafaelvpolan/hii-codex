import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { provarOVermelhoDosTestes } from '../motor-core/lib/vermelho.mjs';
import { verificarVerdeFinal } from '../motor-core/lib/evidencia-codex.mjs';

test('evidência final repete o vermelho e detecta regressão posterior', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-verde-final-'));const git=(...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim();
 try {
  git('init','-q');writeFileSync(join(d,'a.js'),'module.exports = n => n;\n');
  const teste="const {test}=require('node:test'); const assert=require('node:assert/strict'); test('dobro',()=>assert.equal(require('./a.js')(2),4));\n";
  writeFileSync(join(d,'a.test.cjs'),teste);git('add','a.js','a.test.cjs');const antes=git('write-tree');
  const criterio={id:'testes',comando:{binario:process.execPath,argumentos:['--test','a.test.cjs'],diretorio:'.',timeoutMs:10000}};
  const plano={criterios:[criterio],microtasks:[{id:'provar',agente:'chagas',criterios:['testes'],dependeDe:[]},{id:'construir',agente:'dumont',criterios:['testes'],dependeDe:['provar']}]};
  const red=await provarOVermelhoDosTestes({raiz:d,criterios:plano.criterios,testes:['a.test.cjs'],ids:['testes'],arvore:antes,rotulo:'provar'});assert.equal(red.ok,true);
  const estado={planoHash:'abc',planoRevisao:1,checkpoint:{feitas:['provar','construir']},vermelho:[{...red.registro,planoHash:'abc',planoRevisao:1}]};
  writeFileSync(join(d,'a.js'),'module.exports = n => n * 2;\n');git('add','a.js');
  let verde=await verificarVerdeFinal(d,plano,estado,git('write-tree'));assert.equal(verde.aprovado,true);assert.equal(verde.resultados[0].estado,'verde');
  writeFileSync(join(d,'a.js'),'module.exports = n => n * 3;\n');git('add','a.js');
  verde=await verificarVerdeFinal(d,plano,estado,git('write-tree'));assert.equal(verde.aprovado,false);assert.match(verde.motivo,/verde falhou/);
  writeFileSync(join(d,'a.js'),'module.exports = n => n * 2;\n');writeFileSync(join(d,'a.test.cjs'),teste.replace('),4', '),6'));git('add','a.js','a.test.cjs');
  verde=await verificarVerdeFinal(d,plano,estado,git('write-tree'));assert.equal(verde.aprovado,false);assert.match(verde.motivo,/teste do vermelho mudou/);
  await assert.rejects(()=>verificarVerdeFinal(d,plano,{...estado,vermelho:[]},git('write-tree')),/necessária/);
 } finally {rmSync(d,{recursive:true,force:true});}
});
