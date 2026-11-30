import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { conferirRequisitosCodex } from '../motor-core/lib/evidencia-codex.mjs';

test('requisito por título exige teste alcançado por critério aprovado sem filtro', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-requisitos-'));
 try {
  execFileSync('git',['init','-q',d]);
  writeFileSync(join(d,'a.test.cjs'),"const {test}=require('node:test'); test('cancela o job',()=>{});\n");
  writeFileSync(join(d,'b.test.cjs'),"const {test}=require('node:test'); test.skip('limpa o arquivo',()=>{});\n");
  execFileSync('git',['-C',d,'add','a.test.cjs','b.test.cjs']);
  const criterio={id:'teste',comando:{binario:process.execPath,argumentos:['--test','a.test.cjs'],diretorio:'.',timeoutMs:10000}};
  const plano={criterios:[criterio],requisitos:[{requisito:'cancelamento',teste:'cancela o job'}]};
  const aprovado=[{criterio:'teste',estado:'aprovado'}];
  const r=await conferirRequisitosCodex(d,plano,aprovado);assert.equal(r.conferido,true);assert.deepEqual(r.semProva,[]);assert.deepEqual(r.arquivos,['a.test.cjs']);
  assert.equal((await conferirRequisitosCodex(d,plano,[])).semProva.length,1);
  assert.equal((await conferirRequisitosCodex(d,{...plano,requisitos:[{requisito:'limpeza',teste:'limpa o arquivo'}]},aprovado)).semProva.length,1);
  const filtrado={...plano,criterios:[{...criterio,comando:{...criterio.comando,argumentos:['--test','--test-name-pattern=outro','a.test.cjs']}}]};
  assert.equal((await conferirRequisitosCodex(d,filtrado,aprovado)).semProva.length,1);
  assert.equal((await conferirRequisitosCodex(d,{...plano,requisitos:[{requisito:'x',criterio:'teste'}]},[])).semProva.length,1);
 } finally { rmSync(d,{recursive:true,force:true}); }
});
