import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { conferirGarantiasPreservadas } from '../motor-core/lib/garantias-codex.mjs';
import { conferirRequisitosCodex, conferirRequisitosETabelasCodex } from '../motor-core/lib/evidencia-codex.mjs';

test('requisito por título exige teste alcançado por critério aprovado sem filtro', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-requisitos-'));
 try {
  execFileSync('git',['init','-q',d]);
  writeFileSync(join(d,'a.test.cjs'),"const {test}=require('node:test'); test('cancela o job',()=>{});\n");
  writeFileSync(join(d,'b.test.cjs'),"const {test}=require('node:test'); test.skip('limpa o arquivo',()=>{});\n");
  writeFileSync(join(d,'c.test.cjs'),"const {test}=require('node:test');test('alvo ignorado',{skip:true},()=>{});test('outro',()=>{});\n");
  execFileSync('git',['-C',d,'add','a.test.cjs','b.test.cjs','c.test.cjs']);
  const arvore=execFileSync('git',['-C',d,'write-tree'],{encoding:'utf8'}).trim();
  const criterio={id:'teste',comando:{binario:process.execPath,argumentos:['--test','a.test.cjs'],diretorio:'.',timeoutMs:10000}};
  const plano={criterios:[criterio],requisitos:[{requisito:'cancelamento',teste:'cancela o job'}]};
  const aprovado=[{criterio:'teste',estado:'aprovado'}];
  const r=await conferirRequisitosCodex(d,plano,aprovado,arvore);assert.equal(r.conferido,true);assert.deepEqual(r.semProva,[]);assert.deepEqual(r.arquivos,['a.test.cjs']);
  assert.equal((await conferirRequisitosCodex(d,plano,[],arvore)).semProva.length,1);
  assert.equal((await conferirRequisitosCodex(d,{...plano,requisitos:[{requisito:'limpeza',teste:'limpa o arquivo'}]},aprovado,arvore)).semProva.length,1);
  const tabelado={...plano,corridas:[{teste:'cancela o job'},{teste:'limpa o arquivo'}],garantias:[{teste:'cancela o job',arquivo:'b.test.cjs'}],contratos:[{teste:'cancela o job'}]};
  const tabela=await conferirRequisitosETabelasCodex(d,tabelado,aprovado,arvore);
  assert.equal(tabela.tabelas.conferido,true);assert.deepEqual(tabela.tabelas.faltando,['corridas[1] \"limpa o arquivo\"','garantias[0] \"cancela o job\" (em b.test.cjs)']);
  const ok=await conferirRequisitosETabelasCodex(d,{...plano,corridas:[{teste:'cancela o job'}],garantias:[{teste:'cancela o job',arquivo:'a.test.cjs'}],contratos:[{teste:'cancela o job'}]},aprovado,arvore);
  assert.deepEqual(ok.tabelas.faltando,[]);
  const env={...process.env};delete env.NODE_TEST_CONTEXT;
  const saidaReal=execFileSync(process.execPath,['--test','--test-reporter=tap','c.test.cjs'],{cwd:d,encoding:'utf8',env});
  const comSkip={criterios:[{...criterio,comando:{...criterio.comando,argumentos:['--test','c.test.cjs']}}],requisitos:[{requisito:'alvo',teste:'alvo ignorado'}]};
  assert.match(saidaReal,/# skipped 1/);
  assert.equal((await conferirRequisitosCodex(d,comSkip,[{criterio:'teste',estado:'aprovado',saida:saidaReal}],arvore)).semProva.length,1);
  writeFileSync(join(d,'a.test.cjs'),"const {test}=require('node:test'); test('titulo adulterado',()=>{});\n");
  execFileSync('git',['-C',d,'add','a.test.cjs']);
  const adulterado={...plano,requisitos:[{requisito:'x',teste:'titulo adulterado'}]};
  assert.equal((await conferirRequisitosCodex(d,adulterado,aprovado,arvore)).semProva.length,1);
  assert.deepEqual((await conferirRequisitosCodex(d,plano,aprovado,arvore)).semProva,[]);
  await assert.rejects(()=>conferirRequisitosCodex(d,plano,aprovado,'HEAD'),/árvore imutável/);
  const filtrado={...plano,criterios:[{...criterio,comando:{...criterio.comando,argumentos:['--test','--test-name-pattern=outro','a.test.cjs']}}]};
  assert.equal((await conferirRequisitosCodex(d,filtrado,aprovado,arvore)).semProva.length,1);
  assert.equal((await conferirRequisitosCodex(d,{...plano,requisitos:[{requisito:'x',criterio:'teste'}]},[],arvore)).semProva.length,1);
 } finally { rmSync(d,{recursive:true,force:true}); }
});


test('garantia da base não pode ser enfraquecida mantendo o título', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-garantia-base-'));const git=(...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim();
 try {
  git('init','-q');const arquivo=join(d,'base.test.cjs');const original="const {test}=require('node:test');test('garantia',()=>{if(2!==2)throw Error()});\n";
  writeFileSync(arquivo,original);git('add','base.test.cjs');const base=git('write-tree');const plano={garantias:[{garantia:'garantia',onde:'base',teste:'garantia',arquivo:'base.test.cjs'}]};
  assert.equal((await conferirGarantiasPreservadas(d,plano,base,base)).ok,true);
  writeFileSync(arquivo,original.replace('if(2!==2)throw Error()',''));git('add','base.test.cjs');const enfraquecida=git('write-tree');
  const r=await conferirGarantiasPreservadas(d,plano,base,enfraquecida);assert.equal(r.ok,false);assert.match(r.alterados[0],/teste da garantia da base foi alterado/);
  writeFileSync(arquivo,original.replace('const {test}=','const { test } = '));git('add','base.test.cjs');assert.equal((await conferirGarantiasPreservadas(d,plano,base,git('write-tree'))).ok,true);
  git('update-index','--chmod=+x','base.test.cjs');assert.equal((await conferirGarantiasPreservadas(d,plano,base,git('write-tree'))).ok,false);
  git('rm','-q','-f','base.test.cjs');assert.equal((await conferirGarantiasPreservadas(d,plano,base,git('write-tree'))).ok,false);
 } finally {rmSync(d,{recursive:true,force:true});}
});
