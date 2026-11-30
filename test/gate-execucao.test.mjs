import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { dirDaExecucao, novaExecucao, salvarExecucao, salvarPlano, lerExecucao } from '../motor-core/lib/estado.mjs';
import { alertasDoVermelho } from '../motor-core/lib/alertas-vermelho.mjs';
import { executarGateDaExecucao, gateDaExecucaoVigente } from '../motor-core/lib/gate-execucao.mjs';

test('gate persiste na execução e deixa de valer após mudança de árvore ou plano', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-exec-gate-')), repo=join(d,'repo'), logs=join(d,'logs'), motor=join(d,'motor'), bin=join(d,'codex-falso');
 mkdirSync(repo); mkdirSync(logs); const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim();
 const anterior=process.env.MOTOR_HOME, codex=process.env.HII_CODEX_BIN, mutar=process.env.HII_TEST_MUTAR_ESTADO, criteriosAntes=process.env.MOTOR_CRITERIOS_FILE, elencoAntes=process.env.MOTOR_ELENCO_FILE;
 try {
  process.env.MOTOR_HOME=motor; process.env.HII_CODEX_BIN=bin;
  const elenco=join(d,'elenco.json'), elencoOriginal=readFileSync(new URL('../motor-core/config/especialistas.json',import.meta.url),'utf8'); writeFileSync(elenco,elencoOriginal); process.env.MOTOR_ELENCO_FILE=elenco;
  const criterios=join(d,'criterios.json'); const fonte=readFileSync(new URL('../motor-core/config/review-criteria.json',import.meta.url),'utf8'); writeFileSync(criterios,fonte); process.env.MOTOR_CRITERIOS_FILE=criterios;
  git('init','-q'); writeFileSync(join(repo,'a.txt'),'antes\n'); git('add','a.txt');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base'); const base=git('rev-parse','HEAD');
  writeFileSync(join(repo,'a.txt'),'depois\n'); writeFileSync(join(repo,'b.txt'),'novo conteúdo\n');
  writeFileSync(bin, `#!/usr/bin/env node\nprocess.stdin.resume();process.stdin.on('end',()=>{if(process.env.HII_TEST_MUTAR_ESTADO){const fs=require('node:fs'),p=process.env.HII_TEST_MUTAR_ESTADO,e=JSON.parse(fs.readFileSync(p,'utf8'));e.objetivo='alterado';fs.writeFileSync(p,JSON.stringify(e))}console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'revisado',criterio:'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`); chmodSync(bin,0o755);
  const dir=dirDaExecucao(repo,'exec1'); const estado=novaExecucao({id:'exec1',repoRaiz:repo,repo:'teste/repo',base,objetivo:'revisar alteração'});
  estado.status='EXECUTED'; estado.vermelho=[{microtask:'m1',comandos:[{vermelhoDeImport:true}]}]; estado.baseOrigem='indice'; estado.headNaAbertura=base; const plano=salvarPlano(dir,{objetivo:estado.objetivo},1); estado.planoRevisao=1; estado.planoHash=plano.hash; salvarExecucao(dir,estado);
  const req={raiz:repo,id:'exec1',dirLog:logs,spec:{id:'lattes'},limite:140,maxLotes:4};
  const r=await executarGateDaExecucao(req); assert.equal(r.veredito.verdict,'APPROVED');
  assert.deepEqual(r.lentes,['qualidade','arquitetura']); assert.ok(r.lotes.length > 1); assert.equal(r.despachos.length,r.lotes.length*2);
  const adulterado=lerExecucao(repo,'exec1').estado; const despacho=adulterado.revisoesCodex.at(-1).despachos.pop(); salvarExecucao(dir,adulterado);
  assert.equal(await gateDaExecucaoVigente(req),false);
  adulterado.revisoesCodex.at(-1).despachos.push(despacho); salvarExecucao(dir,adulterado);
  assert.equal(lerExecucao(repo,'exec1').estado.status,'EXECUTED');
  assert.equal(await gateDaExecucaoVigente(req),true);assert.match(r.alertas[0],/VERMELHO DE IMPORT/);
  const semLote=lerExecucao(repo,'exec1').estado, originalRevisao=structuredClone(semLote.revisoesCodex.at(-1));
  const loteOmitido=semLote.revisoesCodex.at(-1).lotes.pop().indice;
  semLote.revisoesCodex.at(-1).despachos=semLote.revisoesCodex.at(-1).despachos.filter(x=>x.indice!==loteOmitido);
  salvarExecucao(dir,semLote); assert.equal(await gateDaExecucaoVigente(req),false);
  semLote.revisoesCodex[semLote.revisoesCodex.length-1]=originalRevisao; salvarExecucao(dir,semLote);
  assert.equal(await gateDaExecucaoVigente(req),true);
  const vereditoAlterado=lerExecucao(repo,'exec1').estado; vereditoAlterado.revisoesCodex.at(-1).despachos[0].veredito.verdict='BLOCKED'; salvarExecucao(dir,vereditoAlterado);
  assert.equal(await gateDaExecucaoVigente(req),false); vereditoAlterado.revisoesCodex[vereditoAlterado.revisoesCodex.length-1]=originalRevisao; salvarExecucao(dir,vereditoAlterado);
  const eventos=readFileSync(join(dir,r.diario),'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(eventos.length,2*(r.despachos.length+1)); assert.ok(eventos.every((e,i)=>e.evento===(i%2?'fim':'inicio')));
  assert.equal(eventos[1].uso.input_tokens,2);
  const binOriginal=readFileSync(bin,'utf8'), contagem=join(d,'contador');
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs'),p=${JSON.stringify(contagem)};let n=fs.existsSync(p)?Number(fs.readFileSync(p,'utf8')):0;fs.writeFileSync(p,String(++n));process.stdin.resume();process.stdin.on('end',()=>{if(n===1){console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:7,cached_input_tokens:0,output_tokens:1}}))}else process.exitCode=1})\n`);
  const anteriores=new Set(readdirSync(dir));
  await assert.rejects(()=>executarGateDaExecucao(req),/despacho lote-1-arquitetura falhou/);
  const diarioFalho=readdirSync(dir).find(n=>n.endsWith('.jsonl')&&!anteriores.has(n));
  const falha=readFileSync(join(dir,diarioFalho),'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(falha.map(e=>e.evento),['inicio','fim','inicio','fim']);
  assert.equal(falha[1].uso.input_tokens,7); assert.equal(falha[3].okDespacho,false);
  assert.equal(lerExecucao(repo,'exec1').estado.revisoesCodex.length,1);
  assert.equal(await gateDaExecucaoVigente(req),false);
  writeFileSync(bin,binOriginal);
  await executarGateDaExecucao(req); assert.equal(await gateDaExecucaoVigente(req),true);
  const elencoAlterado=JSON.parse(elencoOriginal); elencoAlterado.especialistas.find(e=>e.id==='lattes').instrucao += ' alterada'; writeFileSync(elenco,JSON.stringify(elencoAlterado));
  assert.equal(await gateDaExecucaoVigente(req),false); writeFileSync(elenco,elencoOriginal);
  const avisoAlterado=lerExecucao(repo,'exec1').estado;avisoAlterado.vermelho[0].comandos[0].vermelhoDeImport=false;salvarExecucao(dir,avisoAlterado);
  assert.equal(await gateDaExecucaoVigente(req),false);avisoAlterado.vermelho[0].comandos[0].vermelhoDeImport=true;salvarExecucao(dir,avisoAlterado);
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','--allow-empty','-qm','commit durante arena');
  assert.equal(await gateDaExecucaoVigente(req),false);
  await assert.rejects(()=>executarGateDaExecucao(req),/HEAD mudou/);
  git('reset','--soft',base);
  const modificado=JSON.parse(fonte); modificado.criterios[0].checa += ' regra alterada'; writeFileSync(criterios,JSON.stringify(modificado));
  assert.equal(await gateDaExecucaoVigente(req),false); writeFileSync(criterios,fonte);
  process.env.HII_TEST_MUTAR_ESTADO=join(dir,'estado.json');
  await assert.rejects(()=>executarGateDaExecucao(req),/estado mudou/);
  delete process.env.HII_TEST_MUTAR_ESTADO;
  assert.equal(lerExecucao(repo,'exec1').estado.objetivo,'alterado');
  assert.equal(await gateDaExecucaoVigente(req),false);
  writeFileSync(join(repo,'a.txt'),'trocado\n'); assert.equal(await gateDaExecucaoVigente(req),false);
  salvarPlano(dir,{objetivo:'plano adulterado'},1); await assert.rejects(()=>gateDaExecucaoVigente(req),/plano da execução foi alterado/);
 } finally {
  if(anterior===undefined) delete process.env.MOTOR_HOME; else process.env.MOTOR_HOME=anterior;
  if(codex===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=codex;
  if(criteriosAntes===undefined) delete process.env.MOTOR_CRITERIOS_FILE; else process.env.MOTOR_CRITERIOS_FILE=criteriosAntes;
  if(elencoAntes===undefined) delete process.env.MOTOR_ELENCO_FILE; else process.env.MOTOR_ELENCO_FILE=elencoAntes;
  if(mutar===undefined) delete process.env.HII_TEST_MUTAR_ESTADO; else process.env.HII_TEST_MUTAR_ESTADO=mutar;
  rmSync(d,{recursive:true,force:true});
 }
});


test('alerta preserva incerteza em prova antiga sem classificação', () => {
 assert.deepEqual(alertasDoVermelho([]),[]);
 assert.match(alertasDoVermelho([{microtask:'m1',comandos:[{}]}])[0],/SEM CLASSIFICAÇÃO/);
 assert.match(alertasDoVermelho([{microtask:'m1',comandos:[{vermelhoDeImport:false},{vermelhoDeImport:true}]}])[0],/VERMELHO DE IMPORT/);
 assert.throws(()=>alertasDoVermelho([{microtask:'../inseguro',comandos:[{}]}]),/inválido/);
});
