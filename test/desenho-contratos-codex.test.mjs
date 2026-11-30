import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, chmodSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { lerExecucao, salvarExecucao } from '../motor-core/lib/estado.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado, mostrarRascunhoCodex } from '../motor-core/lib/plano-codex.mjs';
import { prepararProximaMicrotask } from '../motor-core/lib/despacho-codex.mjs';
import { medirTentativasRegistradas } from '../motor-core/lib/medicao-sessao-codex.mjs';
import { proporContratosDoRascunho } from '../motor-core/lib/desenho-contratos-codex.mjs';

test('E-160: projetista propõe tabela em isolamento e plano revisado ainda exige assinatura',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-desenho-contratos-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex'),saida=join(d,'resposta');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));
 const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim(),frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q');writeFileSync(join(repo,'consumidor.js'),"const idioma='pt';\n");writeFileSync(join(repo,'saida.js'),"module.exports='pt';\n");git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar contrato do consumidor',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',
   criterios:[{id:'check',descricao:'verifica',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],
   microtasks:[{id:'desenhar',titulo:'desenhar',instrucao:'Examinar contrato do consumidor',agente:'martins',escopo:'read-only',dependeDe:[],arquivos:['consumidor.js'],criterios:['check']},
    {id:'editar',titulo:'editar',instrucao:'Alterar saída',agente:'dumont',dependeDe:['desenhar'],arquivos:['saida.js'],criterios:['check']}],
   rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'nenhuma garantia afetada'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.match(draft.pendencias.join(' '),/contratos do consumidor/);
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{let texto=fs.readFileSync(${JSON.stringify(saida)},'utf8');if(texto==='MUTAR'){fs.writeFileSync('saida.js','invadido');texto=JSON.stringify({contratos:[{consumidor:'tela',arquivos:['consumidor.js'],teste:'t',campos:[{nome:'idioma',unidade:'nenhuma',formato:'string',significado:'idioma',valores:[]}]}]})}console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:texto}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};writeFileSync(saida,JSON.stringify({contratos:[]}));
  await assert.rejects(()=>proporContratosDoRascunho(req),/proposta de contratos inválida/);
  assert.equal(lerExecucao(repo,aberta.id).estado.rascunho.hash,draft.hash);
  writeFileSync(saida,'MUTAR');await assert.rejects(()=>proporContratosDoRascunho(req),/árvore ou ramo mudou/);
  assert.equal(readFileSync(join(repo,'saida.js'),'utf8'),"module.exports='pt';\n");
  writeFileSync(saida,JSON.stringify({contratos:[{consumidor:'tela',arquivos:['consumidor.js'],teste:'testa idioma',campos:[{nome:'idioma',unidade:'nenhuma',formato:'string',significado:'idioma da tela',valores:['pt']}]}]}));
  const cli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'desenhar-contratos','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});assert.equal(cli.status,0,cli.stderr);
  const proposta=JSON.parse(cli.stdout);assert.equal(proposta.propostaRequerAprovacao,true);assert.notEqual(proposta.rascunho.hash,draft.hash);assert.equal(proposta.rascunho.status,'READY');assert.deepEqual(proposta.rascunho.pendencias,[]);
  const agora=lerExecucao(repo,aberta.id).estado;assert.equal(agora.desenhosContratos.length,3);assert.equal(agora.desenhosContratos[0].estado,'falhou');assert.equal(agora.desenhosContratos[1].estado,'falhou');assert.equal(agora.desenhosContratos[2].estado,'concluida');
  assert.equal((await mostrarRascunhoCodex({raiz:repo,id:aberta.id})).plano.contratos[0].campos[0].nome,'idioma');
  const pendente=lerExecucao(repo,aberta.id), morto=2147483647;
  pendente.estado.desenhosContratos.push({id:'00000000-0000-4000-8000-000000000099',estado:'executando',rascunhoHash:proposta.rascunho.hash,fingerprint:agora.desenhosContratos[2].fingerprint,processoMotor:morto,processoCodex:process.pid});
  salvarExecucao(pendente.dir,pendente.estado);writeFileSync(join(pendente.dir,'laco.trava'),JSON.stringify({comando:'desenhar-contratos',pid:morto,identidade:'00000000-0000-4000-8000-000000000098'}));
  const recuperar=()=>spawnSync(process.execPath,[resolve('bin/hii.mjs'),'recuperar','--desenho',aberta.id],{cwd:repo,encoding:'utf8'});
  const vivo=recuperar();assert.equal(vivo.status,2);assert.match(vivo.stderr,/ainda está ativo/);
  pendente.estado.desenhosContratos.at(-1).processoCodex=morto;salvarExecucao(pendente.dir,pendente.estado);
  const recuperado=recuperar();assert.equal(recuperado.status,0,recuperado.stderr);assert.equal(JSON.parse(recuperado.stdout).estado,'interrompida');
  assert.equal(lerExecucao(repo,aberta.id).estado.desenhosContratos.at(-1).usage,null);
  await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:proposta.rascunho.hash},{tty:true,lerFrase:async()=>frase});assert.equal(lerExecucao(repo,aberta.id).estado.status,'PLAN_APPROVED');
  const preparado=await prepararProximaMicrotask({raiz:repo,id:aberta.id});assert.equal(preparado.microtask.id,'desenhar');
  assert.match(preparado.prompt,/Examine os consumidores/);assert.match(preparado.prompt,/consumidor.js/);
  const medicao=medirTentativasRegistradas({raiz:repo,id:aberta.id});assert.equal(medicao.desenhosContratos.tentativas,4);assert.equal(medicao.desenhosContratos.comUso,3);
  assert.equal(medicao.desenhosContratos.tokensConhecidos.input_tokens,'6');assert.equal(medicao.desenhosContratos.completo,false);assert.equal(medicao.desenhosContratos.equivalenteApi,null);
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});


test('E-160: consumidor encontrado por busca impede dispensa genérica no plano',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-contrato-consumidor-')),repo=join(d,'repo');mkdirSync(repo);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME'].map(k=>[k,process.env[k]]));
 const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');git('init','-q');
  mkdirSync(join(repo,'core','src','report'),{recursive:true});mkdirSync(join(repo,'front','src'),{recursive:true});
  writeFileSync(join(repo,'core','package.json'),'{}');writeFileSync(join(repo,'front','package.json'),'{}');
  writeFileSync(join(repo,'front','src','useInput.ts'),'export const f = (professionalId: string, customerId: string) => ({ professionalId, customerId })\n');
  git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const objetivo='O payload do job: { startDate, endDate, professionalId, customerId } do export do relatorio.';
  const aberta=await abrirExecucaoCodex(repo,objetivo,git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo,risco:'low',
   criterios:[{id:'check',descricao:'verifica',obrigatorio:true}],microtasks:[{id:'editar',titulo:'gerar relatório',instrucao:'implementar saída',agente:'dumont',dependeDe:[],arquivos:['core/src/report/output.ts'],criterios:['check']}],
   rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'nenhuma garantia afetada',semContratos:'nenhum consumidor externo esperado'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});
  assert.match(draft.pendencias.join(' '),/contratos do consumidor/);assert.match(draft.pendencias.join(' '),/front\/src\/useInput.ts/);
  await assert.rejects(()=>aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>''}),/contratos do consumidor/);
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});
