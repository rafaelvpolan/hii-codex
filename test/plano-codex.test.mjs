import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { dirDaExecucao, lerExecucao } from '../motor-core/lib/estado.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado, assinaturaDoPlanoVigente } from '../motor-core/lib/plano-codex.mjs';
import { despacharMicrotaskIsolada, prepararProximaMicrotask } from '../motor-core/lib/despacho-codex.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';

test('rascunho é vinculado à execução e não aprova plano nem esconde garantias', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-plano-')), repo=join(d,'repo'); mkdirSync(repo);
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME;
 try {
  process.env.MOTOR_HOME=join(d,'estado'); process.env.XDG_CONFIG_HOME=join(d,'config');
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'base\n'); writeFileSync(join(repo,'a.test.js'),"test('garantia original',()=>{})\n"); git('add','a.txt','a.test.js'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  writeFileSync(join(repo,'a.txt'),'alteração anterior\n'); git('add','a.txt');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',':indice'); const estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'c1',descricao:'verificação',obrigatorio:true}],microtasks:[{id:'m1',titulo:'ajuste',instrucao:'editar a saída',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'}};
  const resultado=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});
  assert.equal(resultado.aprovado,false); assert.equal(resultado.status,'READY'); assert.ok(resultado.pendencias.some(p=>p.includes('garantias da base')));
  const atual=lerExecucao(repo,aberta.id).estado; assert.equal(atual.planoRevisao,null); assert.equal(atual.status,'READY');
  assert.deepEqual(JSON.parse(readFileSync(join(dirDaExecucao(repo,aberta.id),'rascunhos',resultado.arquivo),'utf8')),plano);
  await assert.rejects(()=>registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,id:'outra'}}),/outra execução/);
  assert.equal(lerExecucao(repo,aberta.id).estado.rascunho.hash,resultado.hash);
  const completo=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,garantias:[],semGarantias:'alteração não toca garantias anteriores'}});
  assert.equal(completo.pendencias.some(p=>p.includes('garantias da base')),false);
  writeFileSync(join(repo,'a.test.js'),"test('teste novo',()=>{})\n");
  const g={garantia:'contrato preservado',onde:'a.txt',teste:'garantia original',arquivo:'a.test.js'};
  const comBase=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,garantias:[g]}});
  assert.equal(comBase.pendencias.some(p=>p.includes('não encontrado na base')),false);
  const soNoTrabalho=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,garantias:[{...g,teste:'teste novo'}]}});
  assert.ok(soNoTrabalho.pendencias.some(p=>p.includes('não encontrado na base')));
  writeFileSync(join(d,'externo.md'),'# Restrições\nconteúdo\n'); symlinkSync(join(d,'externo.md'),join(repo,'decisao.md'));
  const decisao={texto:'Manter comportamento atual',fonte:'decisao.md: Restrições',data:'2026-11-30'};
  const fonteExterna=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,decisoesDoDono:[decisao]}});
  assert.ok(fonteExterna.pendencias.some(p=>p.includes('não existe') || p.includes('nao existe')));
  assert.ok(fonteExterna.pendencias.some(p=>p.includes('autoria')));
  const desconhecido=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,microtasks:[{...plano.microtasks[0],agente:'inexistente'}]}});
  assert.ok(desconhecido.pendencias.some(p=>p.includes('não existe no elenco')));
  const leitura=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,microtasks:[{...plano.microtasks[0],agente:'martins',arquivos:[]}]}});
  assert.equal(leitura.pendencias.some(p=>p.includes('escritora sem arquivos')),false);
  const conflito=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,microtasks:[{...plano.microtasks[0],agente:'martins',escopo:'escreve'}]}});
  assert.ok(conflito.pendencias.some(p=>p.includes('não tem permissão de escrita')));
  const arquivo=join(d,'plano.json'); writeFileSync(arquivo,JSON.stringify(plano));
  const saida=JSON.parse(execFileSync(process.execPath,[resolve('bin/hii.mjs'),'rascunho','--execucao',aberta.id,'--arquivo',arquivo],{cwd:repo,encoding:'utf8'}));
  assert.equal(saida.aprovado,false); assert.equal(saida.status,'READY');
  const mostrar=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'rascunho','--mostrar',aberta.id],{cwd:repo,encoding:'utf8'});
  const exibido=mostrar(); assert.equal(exibido.status,0); const conteudo=JSON.parse(exibido.stdout);
  assert.deepEqual(conteudo.plano,plano); assert.equal(conteudo.hash,saida.hash); assert.equal(conteudo.aprovado,false);
  writeFileSync(join(dirDaExecucao(repo,aberta.id),'rascunhos',saida.arquivo),'{}\n');
  const adulterado=mostrar(); assert.equal(adulterado.status,2); assert.match(adulterado.stderr,/rascunho foi alterado/);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  rmSync(d,{recursive:true,force:true});
 }
});


test('assinatura promove apenas o rascunho exato e recusa mudança durante a confirmação', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-plano-assinado-')), repo=join(d,'repo'); mkdirSync(repo);
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME, codex=process.env.HII_CODEX_BIN, extra=process.env.HII_TEST_FORA, frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado'); process.env.XDG_CONFIG_HOME=join(d,'config');
  const respostas=[frase,frase]; await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'base\n'); git('add','a.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')); const estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'c1',descricao:'verificação',obrigatorio:true}],microtasks:[{id:'m1',titulo:'ajuste',instrucao:'editar a saída',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'alteração não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano}); assert.deepEqual(draft.pendencias,[]);
  const pedido={raiz:repo,id:aberta.id,hash:draft.hash};
  await assert.rejects(()=>aprovarRascunhoAssinado({...pedido,hash:'0'.repeat(64)},{tty:true,lerFrase:async()=>frase}),/hash ou rascunho/);
  await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:false}),/terminal interativo/);
  await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>{writeFileSync(join(repo,'a.txt'),'mudou\n');return frase}}),/mudou durante/);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'READY');
  const resultado=await aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>frase});
  assert.equal(resultado.status,'PLAN_APPROVED'); assert.equal(resultado.autoriaHumanaVerificada,false);
  const salvo=lerExecucao(repo,aberta.id).estado; assert.equal(salvo.planoHash,draft.hash); assert.equal(salvo.planoRevisao,1);
  assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
  const preparado=await prepararProximaMicrotask({raiz:repo,id:aberta.id});
  assert.equal(preparado.microtask.id,'m1'); assert.equal(preparado.spec.escopo,'escreve'); assert.match(preparado.prompt,/editar a saída/);
  const proxima=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'proxima','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(proxima.status,0,proxima.stderr); assert.match(JSON.parse(proxima.stdout).aviso,/nenhum especialista/);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'PLAN_APPROVED');
  writeFileSync(join(repo,'outra.txt'),'alteração depois da assinatura\n');
  await assert.rejects(()=>prepararProximaMicrotask({raiz:repo,id:aberta.id}),/árvore mudou/);
  rmSync(join(repo,'outra.txt'));
  git('checkout','-q',estado.base); await assert.rejects(()=>prepararProximaMicrotask({raiz:repo,id:aberta.id}),/ramo mudou/); git('checkout','-q','trabalho');
  const bin=join(d,'codex-falso'), logs=join(d,'logs'); mkdirSync(logs);
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{fs.writeFileSync('a.txt','proposta\\n');if(process.env.HII_TEST_FORA)fs.writeFileSync('fora.txt','não previsto\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'arquivo editado'}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin,0o755); process.env.HII_CODEX_BIN=bin;
  const pedidoDespacho={raiz:repo,id:aberta.id,dirLog:logs}; const original=readFileSync(join(repo,'a.txt'),'utf8');
  process.env.HII_TEST_FORA='1'; await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/fora do conjunto/); delete process.env.HII_TEST_FORA;
  assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),original);
  const proposta=await despacharMicrotaskIsolada(pedidoDespacho); assert.equal(proposta.estado,'proposta'); assert.deepEqual(proposta.arquivos,['a.txt']);
  assert.match(readFileSync(proposta.patchArquivo,'utf8'),/proposta/); assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),original);
  await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/proposta pendente/);
  const repetido=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'despachar','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(repetido.status,2); assert.match(repetido.stderr,/proposta pendente/);
  const verificar=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'plano','--verificar',aberta.id],{cwd:repo,encoding:'utf8'});
  const valido=verificar(); assert.equal(valido.status,0); assert.equal(JSON.parse(valido.stdout).vigente,true);
  writeFileSync(join(dirDaExecucao(repo,aberta.id),'planos','revisao-1.json'),'{}\n');
  assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),false);
  assert.equal(verificar().status,1);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  if(codex===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=codex;
  if(extra===undefined) delete process.env.HII_TEST_FORA; else process.env.HII_TEST_FORA=extra;
  rmSync(d,{recursive:true,force:true});
 }
});
