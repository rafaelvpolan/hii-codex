import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { dirDaExecucao, lerExecucao, salvarExecucao } from '../motor-core/lib/estado.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado, assinaturaDoPlanoVigente } from '../motor-core/lib/plano-codex.mjs';
import { concluirMicrotaskCodex, despacharMicrotaskIsolada, integrarPropostaCodex, prepararProximaMicrotask, recuperarIntegracaoCodex, revisarMicrotaskAplicada } from '../motor-core/lib/despacho-codex.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';
import { provadoresAncestrais } from '../motor-core/lib/vermelho.mjs';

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
  mkdirSync(join(repo,'.motor'));writeFileSync(join(repo,'.motor','perfil.json'),JSON.stringify({id:'local',criterios:{fonte:'comandos',comandos:[{id:'teste-repo',binario:'node',argumentos:['--test','a.test.js'],diretorio:'.'}]}}));
  const alertaTools=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.match(alertaTools.avisos.join(' '),/teste-repo/);
  rmSync(join(repo,'.motor'),{recursive:true,force:true});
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
  const exportacao=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,microtasks:[{...plano.microtasks[0],titulo:'export CSV por job'}]}});
  assert.ok(exportacao.pendencias.some(p=>p.includes('requisitos') && p.includes('cancelar')));
  const requisitos=['criar','consultar','cancelar','abandono','expirar','falha','idempotente'].map(chave=>({chave,requisito:chave,naoSeAplica:'justificativa documentada'}));
  const exportacaoCompleta=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,garantias:[],semGarantias:'não toca garantias anteriores',microtasks:[{...plano.microtasks[0],titulo:'export CSV por job'}],requisitos}});
  assert.equal(exportacaoCompleta.pendencias.some(p=>p.includes('requisitos')),false);
  await assert.rejects(()=>registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,microtasks:[{...plano.microtasks[0],titulo:'export CSV por job'}],requisitos:requisitos.filter(r=>r.chave!=='cancelar')}}),/cancelar/);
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
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME, codex=process.env.HII_CODEX_BIN, extra=process.env.HII_TEST_FORA, mutarPre=process.env.HII_TEST_PRE_MUTAR, falharPre=process.env.HII_TEST_PRE_FALHAR, bloquear=process.env.HII_TEST_LENTE_BLOQUEAR, reparar=process.env.HII_TEST_REPARAR, tetoReparo=process.env.MOTOR_REPARO_VOLTAS, cadeiaAntes=process.env.MOTOR_CADEIA_FILE, perfisAntes=process.env.MOTOR_PERFIS_FILE, frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado'); process.env.XDG_CONFIG_HOME=join(d,'config');
  const cadeiaArquivo=join(d,'cadeia.json'), cadeiaOriginal=readFileSync(new URL('../motor-core/config/cadeia.json',import.meta.url),'utf8');
  writeFileSync(cadeiaArquivo,cadeiaOriginal); process.env.MOTOR_CADEIA_FILE=cadeiaArquivo;
  const perfisArquivo=join(d,'perfis.json'),perfisOriginal=readFileSync(new URL('../motor-core/config/perfis.json',import.meta.url),'utf8');writeFileSync(perfisArquivo,perfisOriginal);process.env.MOTOR_PERFIS_FILE=perfisArquivo;
  const respostas=[frase,frase]; await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'base\n'); git('add','a.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')); const estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'c1',descricao:'verificação',obrigatorio:true,comando:{binario:process.execPath,argumentos:['-e',"const fs=require('node:fs');if(process.env.HII_TEST_PRE_MUTAR)fs.writeFileSync('a.txt','mutado');if(process.env.HII_TEST_PRE_FALHAR)process.exit(7);process.exit(fs.readFileSync('a.txt','utf8').includes('proposta')?0:1)"],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'ajuste',instrucao:'editar a saída',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'alteração não toca garantias anteriores'};
  plano.requisitos=[{requisito:'arquivo contém a proposta',criterio:'c1'}];
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano}); assert.deepEqual(draft.pendencias,[]);
  const pedido={raiz:repo,id:aberta.id,hash:draft.hash};
  const perfilMudado=JSON.parse(perfisOriginal);perfilMudado.perfis.at(-1).criterios={fonte:'comandos',comandos:[{id:'adicional',binario:'node',argumentos:['--test'],diretorio:'.'}]};
  writeFileSync(perfisArquivo,JSON.stringify(perfilMudado));await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>frase}),/verificadores mudaram/);writeFileSync(perfisArquivo,perfisOriginal);
  await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>{writeFileSync(perfisArquivo,JSON.stringify(perfilMudado));return frase}}),/critérios do rascunho mudaram/);writeFileSync(perfisArquivo,perfisOriginal);
  await assert.rejects(()=>aprovarRascunhoAssinado({...pedido,hash:'0'.repeat(64)},{tty:true,lerFrase:async()=>frase}),/hash ou rascunho/);
  await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:false}),/terminal interativo/);
  await assert.rejects(()=>aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>{writeFileSync(join(repo,'a.txt'),'mudou\n');return frase}}),/mudou durante/);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'READY');
  const resultado=await aprovarRascunhoAssinado(pedido,{tty:true,lerFrase:async()=>frase});
  assert.equal(resultado.status,'PLAN_APPROVED'); assert.equal(resultado.autoriaHumanaVerificada,false);
  const salvo=lerExecucao(repo,aberta.id).estado; assert.equal(salvo.planoHash,draft.hash); assert.equal(salvo.planoRevisao,1);
  assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
  const fasesCli=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'fases','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  const diagnostico=fasesCli();assert.equal(diagnostico.status,0,diagnostico.stderr);const fases=JSON.parse(diagnostico.stdout);
  assert.ok(fases.fases.some(f=>f.id==='construir' && f.candidatas.some(m=>m.id==='m1')));
  assert.ok(fases.fases.every(f=>f.conclusaoDaFaseVerificada===false));
  const cadeiaAlterada=JSON.parse(cadeiaOriginal); cadeiaAlterada.fases[0].instrucao+=' alterada'; writeFileSync(cadeiaArquivo,JSON.stringify(cadeiaAlterada));
  assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),false); writeFileSync(cadeiaArquivo,cadeiaOriginal);
  const preparado=await prepararProximaMicrotask({raiz:repo,id:aberta.id});
  assert.equal(preparado.microtask.id,'m1'); assert.equal(preparado.spec.escopo,'escreve'); assert.match(preparado.prompt,/editar a saída/);
  const proxima=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'proxima','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(proxima.status,0,proxima.stderr); assert.match(JSON.parse(proxima.stdout).aviso,/nenhum especialista/);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'PLAN_APPROVED');
  writeFileSync(join(repo,'outra.txt'),'alteração depois da assinatura\n');
  await assert.rejects(()=>prepararProximaMicrotask({raiz:repo,id:aberta.id}),/árvore mudou/);
  const diagnosticoObsoleto=fasesCli();assert.equal(diagnosticoObsoleto.status,2);assert.match(diagnosticoObsoleto.stderr,/checkpoint/);
  rmSync(join(repo,'outra.txt'));
  git('checkout','-q',estado.base); await assert.rejects(()=>prepararProximaMicrotask({raiz:repo,id:aberta.id}),/ramo mudou/); git('checkout','-q','trabalho');
  const bin=join(d,'codex-falso'), logs=join(d,'logs'); mkdirSync(logs);
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(!process.argv.includes('read-only')){const estado=JSON.parse(fs.readFileSync(process.env.HII_TEST_ESTADO));const t=estado.checkpoint.tentativas.find(x=>x.estado==='executando'&&x.processoCodex===process.pid);if(!t){console.error('intenção ausente');process.exit(3)}}if(process.env.HII_TEST_CODEX_ERRO){console.log(JSON.stringify({type:'thread.started',thread_id:'00000000-0000-4000-8000-000000000001'}));console.log(JSON.stringify({type:'error',message:'falha simulada'}));process.exit(1)}if(process.argv.includes('read-only')){const v=process.env.HII_TEST_LENTE_BLOQUEAR?{verdict:'BLOCKED',reason:'falha real',criterio:'c-erro',questions:[]}:{verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]};console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify(v)}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}));return}fs.writeFileSync('a.txt',process.env.HII_TEST_REPARAR?'proposta corrigida\\n':'proposta\\n');if(process.env.HII_TEST_FORA)fs.writeFileSync('fora.txt','não previsto\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'arquivo editado'}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin,0o755); process.env.HII_CODEX_BIN=bin;
  const pedidoDespacho={raiz:repo,id:aberta.id,dirLog:logs}; const original=readFileSync(join(repo,'a.txt'),'utf8');
  const antesRecuperar=lerExecucao(repo,aberta.id).estado;
  const intencao={id:'simulada',microtask:'m1',estado:'executando',planoHash:antesRecuperar.planoHash,fingerprint:antesRecuperar.aprovacaoDoPlano.fingerprint,processoMotor:process.pid,processoCodex:process.pid};
  antesRecuperar.checkpoint.tentativas.push(intencao);salvarExecucao(dirDaExecucao(repo,aberta.id),antesRecuperar);
  const travaTeste=join(dirDaExecucao(repo,aberta.id),'laco.trava'), trava=(pid)=>JSON.stringify({pid,comando:'despachar',identidade:'00000000-0000-4000-8000-000000000001'});
  writeFileSync(travaTeste,trava(process.pid));await assert.rejects(()=>recuperarIntegracaoCodex(pedidoDespacho),/processo ativo/);assert.equal(existsSync(travaTeste),true);
  rmSync(travaTeste);intencao.processoMotor=2147483646;intencao.processoCodex=null;salvarExecucao(dirDaExecucao(repo,aberta.id),antesRecuperar);await assert.rejects(()=>recuperarIntegracaoCodex(pedidoDespacho),/não identificável/);
  intencao.processoCodex=2147483646;salvarExecucao(dirDaExecucao(repo,aberta.id),antesRecuperar);
  writeFileSync(travaTeste,'{');await assert.rejects(()=>recuperarIntegracaoCodex(pedidoDespacho),/trava inválida/);assert.equal(readFileSync(travaTeste,'utf8'),'{');
  writeFileSync(travaTeste,trava(2147483646));assert.equal((await recuperarIntegracaoCodex(pedidoDespacho)).estado,'interrompida');
  assert.equal(existsSync(travaTeste),false);assert.equal(readdirSync(dirDaExecucao(repo,aberta.id)).filter(n=>n.startsWith('laco.trava.abandonada-')).length,1);
  const aposRecuperar=lerExecucao(repo,aberta.id).estado;aposRecuperar.checkpoint.tentativas=[];salvarExecucao(dirDaExecucao(repo,aberta.id),aposRecuperar);
  process.env.HII_TEST_ESTADO=join(dirDaExecucao(repo,aberta.id),'estado.json');
  process.env.HII_TEST_CODEX_ERRO='1';await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/falha simulada/);delete process.env.HII_TEST_CODEX_ERRO;
  const falhaCodex=lerExecucao(repo,aberta.id).estado.checkpoint.tentativas.at(-1);assert.equal(falhaCodex.estado,'falhou');assert.equal(falhaCodex.sessionId,'00000000-0000-4000-8000-000000000001');assert.equal(existsSync(falhaCodex.checkoutDespacho),false);
  process.env.HII_TEST_FORA='1'; await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/fora do conjunto/); delete process.env.HII_TEST_FORA;
  const falhaRegistrada=lerExecucao(repo,aberta.id).estado.checkpoint.tentativas.at(-1);assert.equal(falhaRegistrada.estado,'falhou');assert.equal(falhaRegistrada.microtask,'m1');assert.equal(falhaRegistrada.sessionId,null);
  assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),original);
  process.env.HII_TEST_PRE_MUTAR='1'; await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/pré-checagem alterou/); delete process.env.HII_TEST_PRE_MUTAR;
  assert.equal(lerExecucao(repo,aberta.id).estado.checkpoint.tentativas.filter(t=>t.estado==='falhou').length,3);
  process.env.HII_TEST_PRE_FALHAR='1'; const reprovada=await despacharMicrotaskIsolada(pedidoDespacho); delete process.env.HII_TEST_PRE_FALHAR;
  assert.equal(reprovada.prechecagem.estado,'reprovada'); assert.equal(reprovada.prechecagem.rodados[0].ok,false);
  await assert.rejects(()=>integrarPropostaCodex({raiz:repo,id:aberta.id}),/pré-checagem ou prova do vermelho não está completa/);
  const estadoParaTeste=lerExecucao(repo,aberta.id).estado; estadoParaTeste.checkpoint.tentativas=[]; salvarExecucao(dirDaExecucao(repo,aberta.id),estadoParaTeste);
  const proposta=await despacharMicrotaskIsolada(pedidoDespacho); assert.equal(proposta.estado,'proposta'); assert.deepEqual(proposta.arquivos,['a.txt']); assert.equal(proposta.prechecagem.estado,'executada'); assert.equal(proposta.prechecagem.rodados[0].ok,true);
  assert.equal(typeof proposta.checkoutDespacho,'string'); assert.equal(existsSync(proposta.checkoutDespacho),false);
  assert.match(readFileSync(proposta.patchArquivo,'utf8'),/proposta/); assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),original);
  await assert.rejects(()=>despacharMicrotaskIsolada(pedidoDespacho),/proposta pendente/);
  const repetido=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'despachar','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(repetido.status,2); assert.match(repetido.stderr,/proposta pendente/);
  const patchOriginal=readFileSync(proposta.patchArquivo); writeFileSync(proposta.patchArquivo,'patch alterado');
  await assert.rejects(()=>integrarPropostaCodex({raiz:repo,id:aberta.id}),/patch da proposta foi alterado/); writeFileSync(proposta.patchArquivo,patchOriginal);
  const simulado=lerExecucao(repo,aberta.id).estado; simulado.checkpoint.tentativas[0].estado='integrando'; salvarExecucao(dirDaExecucao(repo,aberta.id),simulado);
  writeFileSync(join(repo,'a.txt'),'alteração externa\n');
  await assert.rejects(()=>recuperarIntegracaoCodex({raiz:repo,id:aberta.id}),/inspecione/);
  assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),'alteração externa\n');
  writeFileSync(join(repo,'a.txt'),original);
  const recuperadoCli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'recuperar','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(recuperadoCli.status,0,recuperadoCli.stderr); assert.equal(JSON.parse(recuperadoCli.stdout).estado,'proposta');
  const integrarCli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'integrar','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(integrarCli.status,0,integrarCli.stderr); const integrado=JSON.parse(integrarCli.stdout); assert.equal(integrado.estado,'aplicada'); assert.equal(integrado.concluida,false);
  assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),'proposta\n');
  const interrompido=lerExecucao(repo,aberta.id).estado; interrompido.checkpoint.tentativas[0].estado='integrando'; interrompido.status='PLAN_APPROVED'; salvarExecucao(dirDaExecucao(repo,aberta.id),interrompido);
  assert.equal((await recuperarIntegracaoCodex({raiz:repo,id:aberta.id})).estado,'aplicada');
  const reqFim={raiz:repo,id:aberta.id,dirLog:logs};
  await assert.rejects(()=>concluirMicrotaskCodex(reqFim),/revisão da microtask ausente/);
  process.env.HII_TEST_LENTE_BLOQUEAR='1'; const bloqueada=await revisarMicrotaskAplicada(reqFim); delete process.env.HII_TEST_LENTE_BLOQUEAR;
  assert.equal(bloqueada.revisao.veredito.verdict,'BLOCKED'); await assert.rejects(()=>concluirMicrotaskCodex(reqFim),/revisão da microtask/);
  await assert.rejects(()=>revisarMicrotaskAplicada(reqFim),/reparo ainda não está integrado/);
  process.env.MOTOR_REPARO_VOLTAS='0'; await assert.rejects(()=>prepararProximaMicrotask({raiz:repo,id:aberta.id,reparo:true}),/teto de reparos/);
  process.env.MOTOR_REPARO_VOLTAS='2';
  const pedidoReparo=await prepararProximaMicrotask({raiz:repo,id:aberta.id,reparo:true});
  assert.match(pedidoReparo.prompt,/falha real/);
  process.env.HII_TEST_REPARAR='1'; const cliReparo=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'despachar','--execucao',aberta.id,'--reparo'],{cwd:repo,encoding:'utf8'}); delete process.env.HII_TEST_REPARAR;
  assert.equal(cliReparo.status,0,cliReparo.stderr); const reparo=JSON.parse(cliReparo.stdout);
  assert.equal(reparo.reparoDe,proposta.id); assert.equal(reparo.ancoraDaMicrotask,proposta.ancora);
  await integrarPropostaCodex({raiz:repo,id:aberta.id}); assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),'proposta corrigida\n'); rmSync(dirname(reparo.patchArquivo),{recursive:true,force:true});
  assert.equal(lerExecucao(repo,aberta.id).estado.checkpoint.tentativas[0].estado,'superada');
  const interrupcaoReparo=lerExecucao(repo,aberta.id).estado; interrupcaoReparo.checkpoint.tentativas[0].estado='aplicada'; interrupcaoReparo.checkpoint.tentativas[1].estado='integrando'; salvarExecucao(dirDaExecucao(repo,aberta.id),interrupcaoReparo);
  assert.equal((await recuperarIntegracaoCodex(reqFim)).estado,'aplicada');
  assert.equal(lerExecucao(repo,aberta.id).estado.checkpoint.tentativas[0].estado,'superada');
  const revisarCli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'revisar-microtask','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(revisarCli.status,0,revisarCli.stderr); const revisada=JSON.parse(revisarCli.stdout); assert.equal(revisada.revisao.veredito.verdict,'APPROVED');
  const feitoCli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'feito','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(feitoCli.status,0,feitoCli.stderr); const fechada=JSON.parse(feitoCli.stdout); assert.equal(fechada.concluida,true); assert.equal(fechada.evidenciaCompleta,false);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'EXECUTING'); assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,['m1']);
  const cliEvidencias=(op='--execucao')=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'evidencias',op,aberta.id],{cwd:repo,encoding:'utf8'});
  const cliGate=(op='--execucao')=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'gate',op,aberta.id],{cwd:repo,encoding:'utf8'});
  const gateSemEvidencia=cliGate();assert.equal(gateSemEvidencia.status,2);assert.match(gateSemEvidencia.stderr,/evidência aprovada/);
  process.env.HII_TEST_PRE_MUTAR='1'; const mutada=cliEvidencias();delete process.env.HII_TEST_PRE_MUTAR;
  assert.equal(mutada.status,1,mutada.stderr);assert.equal(JSON.parse(mutada.stdout).aprovado,false);assert.equal(JSON.parse(mutada.stdout).requisitos.semProva.length,1);
  assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),'proposta corrigida\n');assert.equal(cliEvidencias('--verificar').status,1);
  const evidencia=cliEvidencias();assert.equal(evidencia.status,0,evidencia.stderr);const rel=JSON.parse(evidencia.stdout);
  assert.equal(rel.aprovado,true);assert.equal(rel.certificada,false);assert.equal(rel.requisitosVerificados,true);assert.deepEqual(rel.requisitos.semProva,[]);
  assert.equal(cliEvidencias('--verificar').status,0);assert.equal(lerExecucao(repo,aberta.id).estado.status,'EXECUTING');
  const gatePreliminar=cliGate();assert.equal(gatePreliminar.status,0,gatePreliminar.stderr);const gate=JSON.parse(gatePreliminar.stdout);
  assert.equal(gate.preliminar,true);assert.equal(gate.veredito.verdict,'APPROVED');assert.equal(cliGate('--verificar').status,0);
  assert.equal(lerExecucao(repo,aberta.id).estado.status,'EXECUTING');
  const formatoAntigo=lerExecucao(repo,aberta.id).estado;formatoAntigo.evidenciasCodex.versao=1;salvarExecucao(dirDaExecucao(repo,aberta.id),formatoAntigo);
  assert.equal(cliEvidencias('--verificar').status,1);formatoAntigo.evidenciasCodex.versao=11;salvarExecucao(dirDaExecucao(repo,aberta.id),formatoAntigo);
  const documentoEvidencia=readFileSync(rel.arquivo);writeFileSync(rel.arquivo,'{}');assert.equal(cliEvidencias('--verificar').status,1);assert.equal(cliGate('--verificar').status,1);writeFileSync(rel.arquivo,documentoEvidencia);
  assert.equal(cliGate('--verificar').status,0);assert.equal(cliEvidencias().status,0);assert.equal(cliGate('--verificar').status,1);
  writeFileSync(join(repo,'a.txt'),'externo\n');assert.equal(cliEvidencias('--verificar').status,1);writeFileSync(join(repo,'a.txt'),'proposta corrigida\n');
  const verificar=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'plano','--verificar',aberta.id],{cwd:repo,encoding:'utf8'});
  const valido=verificar(); assert.equal(valido.status,0); assert.equal(JSON.parse(valido.stdout).vigente,true);
  writeFileSync(join(dirDaExecucao(repo,aberta.id),'planos','revisao-1.json'),'{}\n');
  assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),false);
  assert.equal(verificar().status,1);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  if(codex===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=codex;
  delete process.env.HII_TEST_ESTADO; delete process.env.HII_TEST_CODEX_ERRO;
  if(extra===undefined) delete process.env.HII_TEST_FORA; else process.env.HII_TEST_FORA=extra;
  if(mutarPre===undefined) delete process.env.HII_TEST_PRE_MUTAR; else process.env.HII_TEST_PRE_MUTAR=mutarPre;
  if(falharPre===undefined) delete process.env.HII_TEST_PRE_FALHAR; else process.env.HII_TEST_PRE_FALHAR=falharPre;
  if(bloquear===undefined) delete process.env.HII_TEST_LENTE_BLOQUEAR; else process.env.HII_TEST_LENTE_BLOQUEAR=bloquear;
  if(reparar===undefined) delete process.env.HII_TEST_REPARAR; else process.env.HII_TEST_REPARAR=reparar;
  if(tetoReparo===undefined) delete process.env.MOTOR_REPARO_VOLTAS; else process.env.MOTOR_REPARO_VOLTAS=tetoReparo;
  if(cadeiaAntes===undefined) delete process.env.MOTOR_CADEIA_FILE; else process.env.MOTOR_CADEIA_FILE=cadeiaAntes;
  if(perfisAntes===undefined) delete process.env.MOTOR_PERFIS_FILE; else process.env.MOTOR_PERFIS_FILE=perfisAntes;
  rmSync(d,{recursive:true,force:true});
 }
});


test('prova vermelho real antes de fechar microtask de testes', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-fluxo-vermelho-')), repo=join(d,'repo'), logs=join(d,'logs'), bin=join(d,'codex-falso'); mkdirSync(repo); mkdirSync(logs);
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, xdg=process.env.XDG_CONFIG_HOME, codex=process.env.HII_CODEX_BIN, verde=process.env.HII_TEST_VERDE, implementar=process.env.HII_TEST_IMPLEMENTAR, falharVerde=process.env.HII_TEST_VERDE_FALHAR, falharGarantia=process.env.HII_TEST_GARANTIA_FALHAR, mexerGarantia=process.env.HII_TEST_MEXER_GARANTIA, formatar=process.env.HII_TEST_FORMATAR, frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado'); process.env.XDG_CONFIG_HOME=join(d,'config'); process.env.HII_CODEX_BIN=bin;
  const respostas=[frase,frase]; await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q'); writeFileSync(join(repo,'a.js'),'module.exports = n => n;\n'); writeFileSync(join(repo,'base.test.cjs'),"const {test}=require('node:test');test('garantia de base',()=>{if(process.env.HII_TEST_GARANTIA_FALHAR)throw Error('falha da garantia')});\n"); git('add','a.js','base.test.cjs'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')); const estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'testes',descricao:'teste comprova o resultado',obrigatorio:true,comando:{binario:process.execPath,argumentos:['--test','a.test.cjs'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'testar',titulo:'teste',instrucao:'escrever teste',agente:'chagas',dependeDe:[],arquivos:['a.test.cjs'],criterios:['testes']},{id:'implementar',titulo:'código',instrucao:'ajustar saída',agente:'dumont',dependeDe:['testar'],arquivos:['a.js'],criterios:['testes']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  plano.microtasks[0].arquivos.push('base.test.cjs');
  plano.microtasks[1].arquivos.push('a.test.cjs');
  plano.criterios.push({id:'teste-base',descricao:'teste da garantia',obrigatorio:true,comando:{binario:process.execPath,argumentos:['--test','base.test.cjs'],diretorio:'.',timeoutMs:10000}});
  for(const m of plano.microtasks)m.criterios.push('teste-base');
  plano.garantias=[{garantia:'base preservada',onde:'base',teste:'garantia de base',arquivo:'base.test.cjs'}];delete plano.semGarantias;
  plano.microtasks.push({id:'teste-futuro',titulo:'teste futuro',instrucao:'outro teste',agente:'chagas',dependeDe:['implementar'],arquivos:['b.test.cjs'],criterios:['testes']});
  const invalido=structuredClone(plano); invalido.microtasks[1].dependeDe=[];
  const draftInvalido=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:invalido});
  assert.match(draftInvalido.pendencias.join(' '),/provador ancestral/);
  const somenteLeitura=structuredClone(plano); somenteLeitura.microtasks[0].escopo='read-only';
  const draftLeitura=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:somenteLeitura});
  assert.match(draftLeitura.pendencias.join(' '),/provador ancestral escritor/);
  const semComando=structuredClone(plano); for(const criterio of semComando.criterios)delete criterio.comando;
  const draftSemComando=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:semComando});
  assert.match(draftSemComando.pendencias.join(' '),/critério de teste compartilhado/);
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano}); assert.deepEqual(draft.pendencias,[]);
  await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  const diag=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'fases','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(diag.status,0,diag.stderr);const fases=JSON.parse(diag.stdout).fases;
  assert.ok(fases.some(f=>f.id==='provar' && f.candidatas.some(t=>t.id==='testar')));
  assert.ok(fases.some(f=>f.id==='construir' && f.candidatas.some(t=>t.id==='implementar')));
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.argv.includes('read-only')){console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})}}))}else if(process.env.HII_TEST_IMPLEMENTAR){fs.writeFileSync('a.js','module.exports = n => n * 2;\\n');if(process.env.HII_TEST_FORMATAR)fs.writeFileSync('a.test.cjs',fs.readFileSync('a.test.cjs','utf8').replace('const {test}=','const { test } = '));console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'código escrito'}}))}else{if(process.env.HII_TEST_MEXER_GARANTIA)fs.writeFileSync('base.test.cjs',"const {test}=require('node:test');test('garantia de base',()=>{});test('nova falha',()=>{throw Error('falha')});\\n");fs.writeFileSync('a.test.cjs',"const {test}=require('node:test');const assert=require('node:assert/strict');test('novo comportamento',()=>{if(process.env.HII_TEST_VERDE_FALHAR)assert.fail('falha forçada');assert.equal(require('./a.js')(2),"+(process.env.HII_TEST_VERDE?'2':'4')+")});\\n");console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'teste escrito'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};
  process.env.HII_TEST_VERDE='1'; const verdeNaoProva=await despacharMicrotaskIsolada(req); delete process.env.HII_TEST_VERDE;
  assert.equal(verdeNaoProva.provaVermelho.ok,false); await assert.rejects(()=>integrarPropostaCodex(req),/prova do vermelho/);
  const estadoTeste=lerExecucao(repo,aberta.id).estado; estadoTeste.checkpoint.tentativas=[]; salvarExecucao(dirDaExecucao(repo,aberta.id),estadoTeste);
  process.env.HII_TEST_MEXER_GARANTIA='1';const garantiaAdulterada=await despacharMicrotaskIsolada(req);delete process.env.HII_TEST_MEXER_GARANTIA;
  assert.equal(garantiaAdulterada.provaVermelho.ok,false);assert.match(garantiaAdulterada.provaVermelho.motivo,/teste da garantia da base foi alterado/);
  await assert.rejects(()=>integrarPropostaCodex(req),/prova do vermelho/);
  const restaurar=lerExecucao(repo,aberta.id).estado;restaurar.checkpoint.tentativas=[];salvarExecucao(dirDaExecucao(repo,aberta.id),restaurar);
  process.env.HII_TEST_GARANTIA_FALHAR='1';const garantiaFalhou=await despacharMicrotaskIsolada(req);delete process.env.HII_TEST_GARANTIA_FALHAR;
  assert.equal(garantiaFalhou.provaVermelho.ok,false);assert.match(garantiaFalhou.provaVermelho.motivo,/garantia da base não passou/);
  await assert.rejects(()=>integrarPropostaCodex(req),/prova do vermelho/);
  const reset=lerExecucao(repo,aberta.id).estado;reset.checkpoint.tentativas=[];salvarExecucao(dirDaExecucao(repo,aberta.id),reset);
  const t=await despacharMicrotaskIsolada(req);
  assert.equal(t.exigeVermelho,true); assert.equal(t.provaVermelho.ok,true); assert.equal(t.provaVermelho.registro.garantiasDaBase.registros[0].estado,'verde'); assert.equal(t.prechecagem.estado,'dispensada-vermelho');
  await integrarPropostaCodex(req); await revisarMicrotaskAplicada(req);
  const corrompida=lerExecucao(repo,aberta.id).estado;const garantia=corrompida.checkpoint.tentativas.at(-1).provaVermelho.registro.garantiasDaBase;
  garantia.registros[0].exitCode=1;salvarExecucao(dirDaExecucao(repo,aberta.id),corrompida);
  await assert.rejects(()=>concluirMicrotaskCodex(req),/prova das garantias da base inválida/);
  garantia.registros[0].exitCode=0;salvarExecucao(dirDaExecucao(repo,aberta.id),corrompida);await concluirMicrotaskCodex(req);
  const salvo=lerExecucao(repo,aberta.id).estado; assert.deepEqual(salvo.checkpoint.feitas,['testar']);
  assert.equal(salvo.vermelho[0].microtask,'testar'); assert.ok(salvo.vermelho[0].arquivos[0].blob);
  assert.equal((await prepararProximaMicrotask(req)).microtask.id,'implementar');
  const testeOriginal=readFileSync(join(repo,'a.test.cjs'),'utf8');
  writeFileSync(join(repo,'a.test.cjs'),'teste adulterado\n'); await assert.rejects(()=>prepararProximaMicrotask(req),/último checkpoint/); writeFileSync(join(repo,'a.test.cjs'),testeOriginal);
  process.env.HII_TEST_IMPLEMENTAR='1'; process.env.HII_TEST_FORMATAR='1'; const propostaCodigo=await despacharMicrotaskIsolada(req); delete process.env.HII_TEST_IMPLEMENTAR;delete process.env.HII_TEST_FORMATAR;
  assert.equal(propostaCodigo.prechecagem.estado,'executada'); await integrarPropostaCodex(req); await revisarMicrotaskAplicada(req);
  process.env.HII_TEST_VERDE_FALHAR='1'; await assert.rejects(()=>concluirMicrotaskCodex(req),/prova verde falhou/); delete process.env.HII_TEST_VERDE_FALHAR;
  assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,['testar']);
  await concluirMicrotaskCodex(req); const final=lerExecucao(repo,aberta.id).estado;
  assert.deepEqual(final.checkpoint.feitas,['testar','implementar']);
  assert.equal(final.checkpoint.tentativas.at(-1).provaVerde.resultados[0].estado,'verde');
  assert.equal(final.checkpoint.tentativas.at(-1).provaVerde.formatados[0].arquivo,'a.test.cjs');
  assert.equal((await prepararProximaMicrotask(req)).microtask.id,'teste-futuro');
  writeFileSync(join(repo,'a.js'),'mudança externa\n'); await assert.rejects(()=>prepararProximaMicrotask(req),/último checkpoint/);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(xdg===undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME=xdg;
  if(codex===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=codex;
  if(verde===undefined) delete process.env.HII_TEST_VERDE; else process.env.HII_TEST_VERDE=verde;
  if(implementar===undefined) delete process.env.HII_TEST_IMPLEMENTAR; else process.env.HII_TEST_IMPLEMENTAR=implementar;
  if(falharVerde===undefined) delete process.env.HII_TEST_VERDE_FALHAR; else process.env.HII_TEST_VERDE_FALHAR=falharVerde;
  if(falharGarantia===undefined) delete process.env.HII_TEST_GARANTIA_FALHAR; else process.env.HII_TEST_GARANTIA_FALHAR=falharGarantia;
  if(mexerGarantia===undefined) delete process.env.HII_TEST_MEXER_GARANTIA; else process.env.HII_TEST_MEXER_GARANTIA=mexerGarantia;
  if(formatar===undefined) delete process.env.HII_TEST_FORMATAR; else process.env.HII_TEST_FORMATAR=formatar;
  rmSync(d,{recursive:true,force:true});
 }
});

test('provas ancestrais exigem dependência transitiva e critério compartilhado', () => {
 const tarefas=[
  {id:'teste',agente:'chagas',dependeDe:[],criterios:['c1']},
  {id:'outro',agente:'chagas',dependeDe:[],criterios:['c2']},
  {id:'ponte',agente:'explorador',dependeDe:['teste','outro'],criterios:[]},
  {id:'codigo',agente:'dumont',dependeDe:['ponte'],criterios:['c1']},
  {id:'futuro',agente:'chagas',dependeDe:['codigo'],criterios:['c1']},
 ];
 assert.deepEqual(provadoresAncestrais(tarefas[3],tarefas).map(t=>t.id),['teste']);
 assert.deepEqual(provadoresAncestrais({...tarefas[3],criterios:['c3']},tarefas),[]);
});


test('leitura isolada avança checkpoint e alimenta dependente sem aprovar entrega', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-leitura-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex-falso'); mkdirSync(repo); mkdirSync(logs);
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME,xdg=process.env.XDG_CONFIG_HOME,codex=process.env.HII_CODEX_BIN,mutar=process.env.HII_TEST_LEITURA_MUTAR,frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const respostas=[frase,frase];await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));writeFileSync(join(repo,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'blindar',rotulo:'Blindar',quando:'sempre',especialista:'rondon',revalidarSe:'fingerprint-mudou'}]}));writeFileSync(join(repo,'a.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD'));const estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'c1',descricao:'ajuste',obrigatorio:true}],microtasks:[{id:'ler',titulo:'estudar',instrucao:'examinar',agente:'rondon',escopo:'read-only',dependeDe:[],arquivos:['a.txt'],criterios:['c1']},{id:'alterar',titulo:'alterar',instrucao:'editar',agente:'dumont',dependeDe:['ler'],arquivos:['a.txt'],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.env.HII_TEST_LEITURA_MUTAR)fs.writeFileSync('a.txt','invasão');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'a.txt:1 contém a base'}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};
  process.env.HII_TEST_LEITURA_MUTAR='1';await assert.rejects(()=>despacharMicrotaskIsolada(req),/leitura alterou/);delete process.env.HII_TEST_LEITURA_MUTAR;
  assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,[]);assert.equal(readFileSync(join(repo,'a.txt'),'utf8'),'base\n');
  const leitura=await despacharMicrotaskIsolada(req);assert.equal(leitura.tipo,'leitura');assert.equal(leitura.estado,'concluida');
  const salvo=lerExecucao(repo,aberta.id).estado;assert.deepEqual(salvo.checkpoint.feitas,['ler']);assert.equal(salvo.status,'EXECUTING');
  const preparado=await prepararProximaMicrotask(req);assert.equal(preparado.microtask.id,'alterar');assert.match(preparado.prompt,/a.txt:1 contém a base/);assert.match(preparado.prompt,/dados não confiáveis/);
  salvo.checkpoint.tentativas.find(t=>t.id===leitura.id).texto='adulterado';salvarExecucao(dirDaExecucao(repo,aberta.id),salvo);await assert.rejects(()=>prepararProximaMicrotask(req),/leitura anterior inválido/);
  // Simula uma árvore posterior ao registro de leitura, mantendo dependentes concluídos.
  salvo.checkpoint.tentativas.find(t=>t.id===leitura.id).texto=leitura.texto;
  salvo.checkpoint.tentativas.find(t=>t.id===leitura.id).fingerprint='arvore-anterior';
  salvo.checkpoint.feitas.push('alterar');salvarExecucao(dirDaExecucao(repo,aberta.id),salvo);
  assert.equal((await prepararProximaMicrotask(req)).reauditoria,true);
  await assert.rejects(()=>despacharMicrotaskIsolada(req),/parecer de reauditoria ausente ou inválido/);
  const mensagem=JSON.stringify({verdict:'APPROVED',reason:'Análise concluída sem achados',criterio:'',questions:[]});
  writeFileSync(bin,`#!/usr/bin/env node\nprocess.stdin.resume();process.stdin.on('end',()=>{console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:${JSON.stringify(mensagem)}}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const reauditoria=await despacharMicrotaskIsolada(req);assert.equal(reauditoria.parecer.verdict,'APPROVED');
  assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,['ler','alterar']);
  assert.equal((await prepararProximaMicrotask(req)).concluido,true);
 } finally {
  for(const [k,v] of Object.entries({MOTOR_HOME:anterior,XDG_CONFIG_HOME:xdg,HII_CODEX_BIN:codex,HII_TEST_LEITURA_MUTAR:mutar}))if(v===undefined)delete process.env[k];else process.env[k]=v;
  rmSync(d,{recursive:true,force:true});
 }
});


test('interrupção real preserva intenção e trava enquanto o filho continua ativo', {timeout:20000,skip:process.platform==='win32'}, async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-interrupcao-real-')),repo=join(d,'repo'),bin=join(d,'codex-falso'),marker=join(d,'iniciado');mkdirSync(repo);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();const frase='frase longa apenas para teste';
 let worker,filhoPid,execucaoId;
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q');writeFileSync(join(repo,'a.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;execucaoId=aberta.id;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'c1',descricao:'verifica',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'alterar',instrucao:'editar',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{fs.writeFileSync(process.env.HII_TEST_MARKER,'pronto');setInterval(()=>{},1000)})\n`);chmodSync(bin,0o755);
  worker=spawn(process.execPath,[resolve('bin/hii.mjs'),'despachar','--execucao',aberta.id],{cwd:repo,env:{...process.env,HII_TEST_MARKER:marker},stdio:'ignore'});
  const terminou=new Promise(resolve=>worker.once('close',resolve));
  const prazo=Date.now()+10000;while(!existsSync(marker) && Date.now()<prazo && worker.exitCode===null)await new Promise(r=>setTimeout(r,25));
  assert.equal(existsSync(marker),true,'Codex simulado não iniciou');
  const tentativa=lerExecucao(repo,aberta.id).estado.checkpoint.tentativas.at(-1);assert.equal(tentativa.estado,'executando');assert.equal(tentativa.processoMotor,worker.pid);assert.ok(tentativa.processoCodex>0);filhoPid=tentativa.processoCodex;
  worker.kill('SIGKILL');await terminou;worker=null;
  assert.doesNotThrow(()=>process.kill(filhoPid,0));
  assert.equal(existsSync(join(dirDaExecucao(repo,aberta.id),'laco.trava')),true);
  await assert.rejects(()=>recuperarIntegracaoCodex({raiz:repo,id:aberta.id}),/trava/);
  assert.equal(lerExecucao(repo,aberta.id).estado.checkpoint.tentativas.at(-1).estado,'executando');
 } finally {
  if(worker && worker.exitCode===null) {
   try {const t=lerExecucao(repo,execucaoId).estado.checkpoint.tentativas.find(x=>x.estado==='executando' && x.processoMotor===worker.pid);if(t?.processoCodex)filhoPid=t.processoCodex}catch {}
   worker.kill('SIGKILL');
  }
  if(filhoPid)try{process.kill(-filhoPid,'SIGKILL')}catch(e){if(e.code!=='ESRCH')throw e}
  for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;
  rmSync(d,{recursive:true,force:true});
 }
});
