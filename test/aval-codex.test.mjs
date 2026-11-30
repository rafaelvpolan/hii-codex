import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { definirChave, lerChave } from '../motor-core/lib/chave-humana.mjs';
import { assinarArvoreCodex, conferirAvalCodex } from '../motor-core/lib/aval-codex.mjs';

test('aval assinado vincula execução, checkout, base e árvore atual', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-aval-codex-')); const repo=join(d,'repo'), config=join(d,'config'); mkdirSync(repo); mkdirSync(config);
 const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim(); const frase='frase longa apenas para teste';
 try {
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'base\n'); git('add','a.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  const base=git('rev-parse','HEAD'); writeFileSync(join(repo,'a.txt'),'mudança\n');
  const respostas=[frase,frase]; await definirChave({env:{XDG_CONFIG_HOME:config},tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  const chave=lerChave({XDG_CONFIG_HOME:config}); const pedido={execucao:'exec-1',raiz:repo,base,chave};
  const aval=await assinarArvoreCodex(pedido,{tty:true,lerFrase:async()=>frase});
  assert.equal(await conferirAvalCodex({...pedido,aval}),true);
  assert.equal(await conferirAvalCodex({...pedido,execucao:'outra',aval}),false);
  assert.equal(await conferirAvalCodex({...pedido,aval:{...aval,assinatura:{...aval.assinatura,sig:'AA=='}}}),false);
  await assert.rejects(()=>assinarArvoreCodex(pedido,{tty:false}),/terminal interativo/);
  writeFileSync(join(repo,'a.txt'),'outra\n'); assert.equal(await conferirAvalCodex({...pedido,aval}),false);
  await assert.rejects(()=>assinarArvoreCodex(pedido,{tty:true,lerFrase:async()=>{writeFileSync(join(repo,'a.txt'),'trocou\n');return frase}}),/árvore mudou/);
 } finally { rmSync(d,{recursive:true,force:true}); }
});
