import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs';
import { lerExecucao, salvarExecucao } from '../motor-core/lib/estado.mjs';
import { definirChave } from '../motor-core/lib/chave-humana.mjs';
import { registrarRascunhoCodex, aprovarRascunhoAssinado, assinaturaDoPlanoVigente } from '../motor-core/lib/plano-codex.mjs';
import { despacharMicrotaskIsolada, integrarPropostaCodex, revisarMicrotaskAplicada, concluirMicrotaskCodex, prepararProximaMicrotask } from '../motor-core/lib/despacho-codex.mjs';
import { medirSessaoDaTentativa } from '../motor-core/lib/medicao-sessao-codex.mjs';
import { concluirExecucaoCodex, fechoExecucaoVigente } from '../motor-core/lib/fecho-execucao-codex.mjs';
import { coletarEvidenciaCodex, evidenciaCodexVigente } from '../motor-core/lib/evidencia-codex.mjs';
import { executarGateDaExecucao, gateDaExecucaoVigente } from '../motor-core/lib/gate-execucao.mjs';
import { assinarAvalDaExecucao, avalDaExecucaoVigente } from '../motor-core/lib/aval-execucao-codex.mjs';
import { diagnosticarFasesCodex } from '../motor-core/lib/fases-codex.mjs';
import { fingerprintDoTrabalho } from '../motor-core/lib/evidencias.mjs';
import { toolsDoDiff, toolsParaArquivos, avaliarMudancasConfiguracao } from '../motor-core/lib/tools-obrigatorias-codex.mjs';

test('deriva verificadores obrigatórios do diff real e não aceita comando diferente pelo mesmo ID', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-diff-'));const git=(...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim();
 try {
  git('init','-q');mkdirSync(join(d,'.motor'));writeFileSync(join(d,'.motor','perfil.json'),JSON.stringify({id:'local',criterios:{fonte:'comandos',comandos:[{id:'teste',binario:'node',argumentos:['--test','a.test.cjs'],diretorio:'.'}]}}));
  writeFileSync(join(d,'a.js'),'antes');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');const base=git('rev-parse','HEAD');
  writeFileSync(join(d,'a.js'),'depois');git('add','a.js');const arvore=git('write-tree');
  const incompleto=[{id:'teste',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.'}}];
  const r=await toolsDoDiff(d,base,arvore,incompleto);assert.deepEqual(r.arquivos,['a.js']);assert.deepEqual(r.faltando.map(x=>x.id),['teste']);
  const completo=[{id:'teste',obrigatorio:true,comando:{binario:'node',argumentos:['--test','a.test.cjs'],diretorio:'.'}}];
  assert.deepEqual((await toolsDoDiff(d,base,arvore,completo)).faltando,[]);
  assert.deepEqual(toolsParaArquivos(d,['a.js'],completo).faltando,[]);
  writeFileSync(join(d,'package.json'),'{}');git('add','package.json');
  const comConfig=await toolsDoDiff(d,base,git('write-tree'),completo);assert.deepEqual(comConfig.configuracoesAlteradas,['package.json']);
  assert.equal(comConfig.perfilBase.perfil,'local');assert.deepEqual(comConfig.perfilBase.faltando,[]);
  writeFileSync(join(d,'.motor','perfil.json'),JSON.stringify({id:'novo',criterios:{fonte:'comandos',comandos:[{id:'outro',binario:'node',argumentos:['--test','outro.test.cjs'],diretorio:'.'}]}}));git('add','.motor/perfil.json');
  const alterado=await toolsDoDiff(d,base,git('write-tree'),completo);assert.equal(alterado.perfil,'novo');assert.equal(alterado.perfilBase.perfil,'local');assert.deepEqual(alterado.faltando.map(x=>x.id),['outro']);assert.deepEqual(alterado.perfilBase.faltando,[]);
  const antesIndice=git('write-tree'), antesHead=git('rev-parse','HEAD');
  const baseArvore=git('rev-parse',`${base}^{tree}`), porIndice=await toolsDoDiff(d,baseArvore,antesIndice,completo);
  assert.deepEqual(porIndice,alterado);assert.equal(git('write-tree'),antesIndice);assert.equal(git('rev-parse','HEAD'),antesHead);
  assert.deepEqual(git('worktree','list','--porcelain').split('\n').filter(x=>x.startsWith('worktree ')).length,1);
  writeFileSync(join(d,'.motor','perfil.json'),'{');assert.throws(()=>toolsParaArquivos(d,['a.js'],completo));
  await assert.rejects(()=>toolsDoDiff(d,'main',arvore,completo),/base ou árvore inválida/);
 } finally {rmSync(d,{recursive:true,force:true});}
});


test('evidência não aprova validador do perfil omitido do plano', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-fluxo-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();const frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;const respostas=[frase,frase];await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));writeFileSync(join(repo,'.motor','perfil.json'),JSON.stringify({id:'local',criterios:{fonte:'comandos',comandos:[{id:'teste-repo',binario:'node',argumentos:['--test','a.test.cjs'],diretorio:'.'}]}}));
  writeFileSync(join(repo,'a.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'check',descricao:'verifica',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'ajustar',instrucao:'editar',agente:'dumont',dependeDe:[],arquivos:['a.txt'],criterios:['check']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.match(draft.avisos.join(' '),/teste-repo/);assert.deepEqual(draft.pendencias,[]);await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{console.log(JSON.stringify({type:'thread.started',thread_id:'00000000-0000-4000-8000-000000000001'}));if(process.argv.includes('read-only'))console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}));else{fs.writeFileSync('a.txt','editado\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};const tentativa=await despacharMicrotaskIsolada(req);
  const sessoes=join(d,'sessions');mkdirSync(sessoes);const sid=tentativa.sessionId,turno='t1';
  const eventos=[{type:'session_meta',payload:{id:sid,cwd:tentativa.checkoutDespacho}},{type:'turn_context',payload:{root_turn_id:turno,model:'gpt-6.1-sol'}},{type:'token_usage_record',payload:{session_id:sid,root_turn_id:turno,response_id:'r1',usage:{input_tokens:2,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:1}}}];
  writeFileSync(join(sessoes,`rollout-2026-11-30T00-00-00-${sid}.jsonl`),eventos.map(JSON.stringify).join('\n'));
  const medicao=medirSessaoDaTentativa({raiz:repo,id:aberta.id,tentativaId:tentativa.id,diretorio:sessoes});assert.equal(medicao.verificacaoCheckout,'caminho-registrado');assert.equal(medicao.usoPorModelo[0].input_tokens,'2');assert.equal(medicao.incluiSessoesFilhas,false);
  assert.throws(()=>medirSessaoDaTentativa({raiz:repo,id:aberta.id,tentativaId:'inexistente',diretorio:sessoes}),/ausente/);
  const semArquivo=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'medicao','--execucao',aberta.id],{cwd:repo,encoding:'utf8'});assert.equal(semArquivo.status,0,semArquivo.stderr);const soCheckpoint=JSON.parse(semArquivo.stdout);assert.equal(soCheckpoint.usoPorModelo[0].input_tokens,'2');assert.equal(soCheckpoint.usoPorModelo[0].modelo,null);assert.equal(soCheckpoint.usoPorModelo[0].cache_write_input_tokens,null);assert.equal(soCheckpoint.equivalenteApi,null);
  const cli=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'medicao','--execucao',aberta.id,'--tentativa',tentativa.id,'--sessoes',sessoes],{cwd:repo,encoding:'utf8'});assert.equal(cli.status,0,cli.stderr);assert.equal(JSON.parse(cli.stdout).usoPorModelo[0].input_tokens,'2');
  eventos[1].payload.model='modelo-sem-tarifa';writeFileSync(join(sessoes,`rollout-2026-11-30T00-00-00-${sid}.jsonl`),eventos.map(JSON.stringify).join('\n'));
  const semTarifa=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'medicao','--execucao',aberta.id,'--tentativa',tentativa.id,'--sessoes',sessoes],{cwd:repo,encoding:'utf8'});assert.equal(semTarifa.status,0,semTarifa.stderr);assert.equal(JSON.parse(semTarifa.stdout).custoEquivalenteApi,null);
  const diario=join(lerExecucao(repo,aberta.id).dir,'gate-00000000-0000-4000-8000-000000000010.jsonl');
  writeFileSync(diario,[{evento:'inicio',unidade:'lote-1-qualidade'},{evento:'fim',unidade:'lote-1-qualidade',okDespacho:true,sessionId:'00000000-0000-4000-8000-000000000011',modeloSolicitado:null,uso:{input_tokens:9,cached_input_tokens:0,output_tokens:1}},{evento:'inicio',unidade:'lote-1-arquitetura'}].map(JSON.stringify).join('\n')+'\n');
  const agregado=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'medicao','--execucao',aberta.id,'--sessoes',sessoes],{cwd:repo,encoding:'utf8'});assert.equal(agregado.status,0,agregado.stderr);const resumo=JSON.parse(agregado.stdout);assert.equal(resumo.tentativasRegistradas,1);assert.equal(resumo.usoPorModelo[0].input_tokens,'2');assert.equal(resumo.equivalenteApi,null);assert.equal(resumo.incluiFalhasNaoRegistradas,false);assert.equal(resumo.gate.tokensConhecidos.input_tokens,'9');assert.equal(resumo.gate.completo,false);assert.match(resumo.gate.problemas.join(),/sem fim/);
  const ruim=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'medicao','--execucao',aberta.id,'--tentativa','ausente','--sessoes',sessoes],{cwd:repo,encoding:'utf8'});assert.equal(ruim.status,2);
  await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
  const evid=await coletarEvidenciaCodex(req);assert.equal(evid.criteriosAprovados,true);assert.equal(evid.aprovado,false);assert.deepEqual(evid.tools.faltando.map(x=>x.id),['teste-repo']);assert.equal(await evidenciaCodexVigente(req),false);
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});


test('limpa worktrees quando o perfil da base é inválido', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-base-invalida-'));const git=(...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim();
 try {
  git('init','-q');mkdirSync(join(d,'.motor'));writeFileSync(join(d,'.motor','perfil.json'),'{');
  git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');const base=git('rev-parse','HEAD');
  writeFileSync(join(d,'.motor','perfil.json'),JSON.stringify({id:'ok',criterios:{fonte:'manual'}}));git('add','.');const arvore=git('write-tree');
  await assert.rejects(()=>toolsDoDiff(d,base,arvore,[]));
  await assert.rejects(()=>toolsDoDiff(d,git('rev-parse',`${base}^{tree}`),arvore,[]));
  assert.equal(git('write-tree'),arvore);
  assert.equal(git('worktree','list','--porcelain').split('\n').filter(x=>x.startsWith('worktree ')).length,1);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('deriva scripts obrigatórios de pacote aninhado tocado pelo diff', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-aninhado-'));
 try {
  mkdirSync(join(d,'apps','web','src'),{recursive:true});
  writeFileSync(join(d,'package.json'),JSON.stringify({scripts:{test:'node --test'}}));
  writeFileSync(join(d,'apps','web','package.json'),JSON.stringify({scripts:{test:'node --test'}}));
  const r=toolsParaArquivos(d,['apps/web/src/a.js'],[]);
  assert.equal(r.perfil,'node');assert.deepEqual(r.faltando.map(x=>x.id),['test--','test-apps-web']);
  assert.throws(()=>toolsParaArquivos(d,['../fora.js'],[]),/arquivo inválido/);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('deriva validadores de linguagens distintas nos projetos tocados', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-poliglota-'));
 try {
  mkdirSync(join(d,'apps','api','src'),{recursive:true});mkdirSync(join(d,'apps','web','src'),{recursive:true});
  writeFileSync(join(d,'package.json'),JSON.stringify({scripts:{test:'node --test'}}));
  writeFileSync(join(d,'apps','web','package.json'),JSON.stringify({scripts:{test:'node --test'}}));
  writeFileSync(join(d,'apps','api','go.mod'),'module example.invalid/api\n');
  const r=toolsParaArquivos(d,['apps/web/src/a.js','apps/api/src/a.go'],[]);
  assert.deepEqual(r.projetos,[{diretorio:'.',perfil:'node'},{diretorio:'apps/api',perfil:'go'},{diretorio:'apps/web',perfil:'node'}]);
  assert.deepEqual(r.faltando.map(x=>x.id),['test--','test-apps-web','build','vet','test']);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('substituição por ID repetido não dispensa validadores de dois projetos', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-tools-ambiguidade-'));
 try {
  for (const dir of ['a','b']) {mkdirSync(join(d,dir));writeFileSync(join(d,dir,'go.mod'),'module example.invalid/x\n')}
  const r=toolsParaArquivos(d,['a/a.go','b/b.go'],[{id:'test',substituiu:'teste substituído por revisão',obrigatorio:false}]);
  assert.equal(r.faltando.filter(x=>x.id==='test').length,2);assert.equal(r.substituidas.length,0);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('mudança de configuração exige declaração assinável e cobertura das duas árvores',()=>{
 const base={fontePerfil:'comandos',derivadas:[{id:'teste'}],faltando:[],substituidas:[]};
 const tools={...base,configuracoesAlteradas:['package.json'],perfilBase:base};
 const plano={microtasks:[{arquivos:['package.json']}],alteracoesConfiguracao:[{arquivo:'package.json',motivo:'atualizar configuração de teste'}]};
 assert.equal(avaliarMudancasConfiguracao(tools,plano).ok,true);
 assert.equal(avaliarMudancasConfiguracao(tools,{...plano,alteracoesConfiguracao:[]}).ok,false);
 assert.equal(avaliarMudancasConfiguracao({...tools,perfilBase:{...base,faltando:[{id:'teste'}]}},plano).ok,false);
 assert.equal(avaliarMudancasConfiguracao({...tools,perfilBase:{...base,substituidas:[{id:'teste'}]}},plano).ok,false);
 assert.equal(avaliarMudancasConfiguracao({...tools,perfilBase:{...base,fontePerfil:'manual'}},plano).ok,false);
 assert.equal(avaliarMudancasConfiguracao(tools,{...plano,microtasks:[{escopo:'read-only',arquivos:['package.json']}]}).ok,false);
});

for (const aceitarRegua of [false,true]) test(`configuração declarada: aceite de régua ${aceitarRegua?'presente':'ausente'}`,async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-config-fluxo-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();const frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;const respostas=[frase,frase];await definirChave({tty:true,lerFrase:async()=>respostas.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));writeFileSync(join(repo,'.motor','perfil.json'),JSON.stringify({id:'local',criterios:{fonte:'comandos',comandos:[{id:'verifica',binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.'}]}}));
  writeFileSync(join(repo,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'blindar',rotulo:'Blindar',quando:'sempre',especialista:'dumont',revalidarSe:'fingerprint-mudou'}]}));
  writeFileSync(join(repo,'package.json'),JSON.stringify({name:'anterior'}));git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Atualizar configuração',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',criterios:[{id:'verifica',descricao:'verifica',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'ajustar',instrucao:'editar',agente:'dumont',dependeDe:[],arquivos:['package.json'],criterios:['verifica']}],alteracoesConfiguracao:[{arquivo:'package.json',motivo:'atualizar nome do pacote'}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  if(aceitarRegua) {
   const invalido={...plano,aceitesDeRegua:[{arquivo:'outro.json',motivo:'aceito revisar alteração declarada na régua'}]};
   await assert.rejects(()=>registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:invalido}),/alteracoesConfiguracao/);
   await assert.rejects(()=>registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...plano,aceitesDeRegua:[{arquivo:'package.json',motivo:'curto'}]}}),/20 a 500/);
   plano.aceitesDeRegua=[{arquivo:'package.json',motivo:'aceito revisar alteração declarada na régua'}];
  }
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);
  if(aceitarRegua)assert.match(draft.avisos.join(' '),/risco de alteração da régua assumido/);
  await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.argv.includes('read-only'))console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}));else{fs.writeFileSync('package.json',JSON.stringify({name:JSON.parse(fs.readFileSync('package.json','utf8')).name==='novo'?'reauditado':'novo'}));console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};await despacharMicrotaskIsolada(req);await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
  await assert.rejects(()=>executarGateDaExecucao({...req,spec:{id:'lattes'}}),/evidência aprovada e vigente/);
  const evid=await coletarEvidenciaCodex(req);assert.equal(evid.aprovado,true);assert.equal(evid.configuracao.ok,true);assert.equal(evid.certificada,false);assert.equal(await evidenciaCodexVigente(req),true);
  if(aceitarRegua) {
   const fecho=await concluirExecucaoCodex(req);assert.deepEqual(fecho.aceitesDeRegua,plano.aceitesDeRegua);assert.equal(await fechoExecucaoVigente(req),true);
   const adulterado=lerExecucao(repo,aberta.id);adulterado.estado.fechoExecucao.aceitesDeRegua[0].motivo='adulterado';salvarExecucao(adulterado.dir,adulterado.estado);assert.equal(await fechoExecucaoVigente(req),false);return;
  }
  await assert.rejects(()=>concluirExecucaoCodex(req),/anti-sabotagem/);assert.equal(lerExecucao(repo,aberta.id).estado.status,'EXECUTING');
  const reqGate={...req,spec:{id:'lattes'}};
  await assert.rejects(()=>assinarAvalDaExecucao(req,{tty:true,lerFrase:async()=>frase}),/gate preliminar/);
  const gate=await executarGateDaExecucao(reqGate);
  assert.equal(gate.preliminar,true); assert.equal(gate.veredito.verdict,'APPROVED');
  assert.deepEqual(gate.lentes,['qualidade','arquitetura']); assert.equal(await gateDaExecucaoVigente(reqGate),true);
  await assert.rejects(()=>assinarAvalDaExecucao(req,{tty:false}),/terminal interativo/);
  const naoInterativo=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'aval','--assinar',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(naoInterativo.status,2); assert.match(naoInterativo.stderr,/terminal interativo/);
  await assert.rejects(()=>assinarAvalDaExecucao(req,{tty:true,lerFrase:async()=>{writeFileSync(join(repo,'package.json'),JSON.stringify({name:'mudou'}));return frase}}),/mudou durante o aval/);
  writeFileSync(join(repo,'package.json'),JSON.stringify({name:'novo'}));
  assert.equal(await avalDaExecucaoVigente(req),false);
  const aval=await assinarAvalDaExecucao(req,{tty:true,lerFrase:async()=>frase});
  assert.equal(aval.autoriaHumanaVerificada,false); assert.equal(aval.certificada,false); assert.equal(await avalDaExecucaoVigente(req),true);
  const cliAval=spawnSync(process.execPath,[resolve('bin/hii.mjs'),'aval','--verificar',aberta.id],{cwd:repo,encoding:'utf8'});
  assert.equal(cliAval.status,0,cliAval.stderr);assert.equal(JSON.parse(cliAval.stdout).vigente,true);
  await executarGateDaExecucao(reqGate); assert.equal(await avalDaExecucaoVigente(req),false);
  await assinarAvalDaExecucao(req,{tty:true,lerFrase:async()=>frase}); assert.equal(await avalDaExecucaoVigente(req),true);
  // O checkpoint permanece na árvore atual, mas a análise candidata é anterior.
  const execucao=lerExecucao(repo,aberta.id), tentativa=execucao.estado.checkpoint.tentativas.find(t=>t.microtask==='m1' && t.estado==='concluida');
  const fecho=tentativa.fingerprintDoFecho; tentativa.fingerprintDoFecho='arvore-anterior'; salvarExecucao(execucao.dir,execucao.estado);
  assert.equal(await evidenciaCodexVigente(req),false); assert.equal(await gateDaExecucaoVigente(reqGate),false); assert.equal(await avalDaExecucaoVigente(req),false);
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  delete tentativa.fingerprintDoFecho; salvarExecucao(execucao.dir,execucao.estado);
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  tentativa.fingerprintDoFecho=fecho; salvarExecucao(execucao.dir,execucao.estado);
  assert.equal(await evidenciaCodexVigente(req),true); assert.equal(await gateDaExecucaoVigente(reqGate),true); assert.equal(await avalDaExecucaoVigente(req),true);
  tentativa.fingerprintDoFecho='arvore-anterior'; salvarExecucao(execucao.dir,execucao.estado);
  const proxima=await prepararProximaMicrotask(req); assert.equal(proxima.reauditoria,true); assert.equal(proxima.microtask.id,'m1');
  const reauditoria=await despacharMicrotaskIsolada(req); assert.equal(reauditoria.reauditoria,true);
  assert.equal(await evidenciaCodexVigente(req),false);
  await integrarPropostaCodex(req); await revisarMicrotaskAplicada(req); await concluirMicrotaskCodex(req);
  const depois=lerExecucao(repo,aberta.id).estado;
  assert.deepEqual(depois.checkpoint.feitas,['m1']); assert.equal(depois.checkpoint.tentativas.filter(t=>t.microtask==='m1' && t.estado==='concluida').length,2);
  assert.equal((await prepararProximaMicrotask(req)).concluido,true);
  assert.equal(await evidenciaCodexVigente(req),false); assert.equal(await gateDaExecucaoVigente(reqGate),false); assert.equal(await avalDaExecucaoVigente(req),false);
  assert.equal((await coletarEvidenciaCodex(req)).aprovado,true);
  // Reauditoria sem alteração: parecer inválido não pode virar conclusão.
  const estadoReauditado=lerExecucao(repo,aberta.id), ultima=estadoReauditado.estado.checkpoint.tentativas.filter(t=>t.microtask==='m1' && t.estado==='concluida').at(-1);
  ultima.fingerprintDoFecho='arvore-anterior'; salvarExecucao(estadoReauditado.dir,estadoReauditado.estado);
  const parecerArquivo=join(d,'parecer.json'); writeFileSync(parecerArquivo,'não é JSON');
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:fs.readFileSync(${JSON.stringify(parecerArquivo)},'utf8')}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  await assert.rejects(()=>despacharMicrotaskIsolada(req),/parecer de reauditoria ausente ou inválido/);
  writeFileSync(parecerArquivo,JSON.stringify({verdict:'CONDITIONAL',reason:'pendente',criterio:'',questions:[]}));
  await assert.rejects(()=>despacharMicrotaskIsolada(req),/parecer de reauditoria não aprovado/);
  writeFileSync(parecerArquivo,JSON.stringify({verdict:'APPROVED',reason:'Árvore examinada sem achados pendentes',criterio:'',questions:[]}));
  const semPatch=await despacharMicrotaskIsolada(req); assert.equal(semPatch.tipo,'reauditoria-sem-patch'); assert.equal(semPatch.parecer.verdict,'APPROVED');
  assert.equal((await prepararProximaMicrotask(req)).concluido,true);
  const registroSemPatch=lerExecucao(repo,aberta.id), salvoSemPatch=registroSemPatch.estado.checkpoint.tentativas.find(t=>t.id===semPatch.id);
  const textoOriginal=salvoSemPatch.texto, hashPlanoOriginal=salvoSemPatch.planoHash;
  salvoSemPatch.texto='adulterado';salvarExecucao(registroSemPatch.dir,registroSemPatch.estado);
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  salvoSemPatch.texto=textoOriginal;salvoSemPatch.planoHash='plano-antigo';salvarExecucao(registroSemPatch.dir,registroSemPatch.estado);
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  salvoSemPatch.planoHash=hashPlanoOriginal;salvarExecucao(registroSemPatch.dir,registroSemPatch.estado);
  assert.deepEqual(lerExecucao(repo,aberta.id).estado.checkpoint.feitas,['m1']);
  assert.equal(await evidenciaCodexVigente(req),false); assert.equal(await gateDaExecucaoVigente(reqGate),false); assert.equal(await avalDaExecucaoVigente(req),false);
  assert.equal((await coletarEvidenciaCodex(req)).aprovado,true);
  writeFileSync(join(repo,'package.json'),JSON.stringify({name:'modificado'}));
  assert.equal(await evidenciaCodexVigente(req),false); assert.equal(await gateDaExecucaoVigente(reqGate),false); assert.equal(await avalDaExecucaoVigente(req),false);
  await assert.rejects(()=>executarGateDaExecucao(reqGate),/evidência aprovada e vigente/);
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});


for (const dispensada of [false,true]) test(`leitura após alteração real: fase ${dispensada?'dispensada':'obrigatória'}`,async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-reauditoria-real-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));
 const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim(),frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));
  writeFileSync(join(repo,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'blindar',rotulo:'Blindar',quando:'sempre',especialista:'rondon',revalidarSe:'fingerprint-mudou'}]}));
  writeFileSync(join(repo,'a.txt'),'antes\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar arquivo',git('rev-parse','HEAD')),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',
   criterios:[{id:'check',descricao:'verifica arquivo',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],
   microtasks:[{id:'ler',titulo:'auditar',instrucao:'examinar arquivo',agente:'rondon',escopo:'read-only',dependeDe:[],arquivos:['a.txt'],criterios:['check']},
   {id:'editar',titulo:'editar',instrucao:'ajustar arquivo',agente:'dumont',dependeDe:['ler'],arquivos:['a.txt'],criterios:['check']}],
   rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const incompleto={...plano,microtasks:[{...plano.microtasks[1],dependeDe:[]}]};
  const semAuditor=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:incompleto});assert.match(semAuditor.avisos.join(' '),/Blindar \(blindar\)/);
  const dispensado=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...incompleto,dispensaDeFase:[{fase:'blindar',motivo:'fase dispensada neste teste'}]}});
  assert.doesNotMatch(dispensado.avisos.join(' '),/Blindar \(blindar\)/);
  if (dispensada) plano.dispensaDeFase=[{fase:'BLINDAR',motivo:'fase dispensada neste teste'}];
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);assert.doesNotMatch(draft.avisos.join(' '),/Blindar \(blindar\)/);
  const aprovado=await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});assert.ok(Array.isArray(aprovado.avisos));
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{if(process.argv.includes('read-only'))console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'Árvore examinada sem achados',criterio:'',questions:[]})}}));else{fs.writeFileSync('a.txt','depois\\n');console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};
  const leitura=await despacharMicrotaskIsolada(req);assert.equal(leitura.tipo,'leitura');
  const proposta=await despacharMicrotaskIsolada(req);assert.equal(proposta.microtask,'editar');
  await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
  const anterior=lerExecucao(repo,aberta.id).estado;assert.deepEqual(anterior.checkpoint.feitas,['ler','editar']);assert.notEqual(anterior.checkpoint.fingerprint,leitura.fingerprint);
  if (dispensada) {
   assert.equal((await prepararProximaMicrotask(req)).concluido,true);
   assert.equal((await coletarEvidenciaCodex(req)).aprovado,true);assert.equal(await evidenciaCodexVigente(req),true);
   const fecho=await concluirExecucaoCodex(req);assert.equal(fecho.fases[0].dispensa.fase,'blindar');assert.equal(await fechoExecucaoVigente(req),true);
   return;
  }
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  const proxima=await prepararProximaMicrotask(req);assert.equal(proxima.reauditoria,true);assert.equal(proxima.microtask.id,'ler');
  const reauditoria=await despacharMicrotaskIsolada(req);assert.equal(reauditoria.tipo,'leitura');assert.equal(reauditoria.parecer.verdict,'APPROVED');assert.equal(reauditoria.fingerprint,anterior.checkpoint.fingerprint);
  const consulta=lerExecucao(repo,aberta.id), depois=consulta.estado;assert.deepEqual(depois.checkpoint.feitas,['ler','editar']);assert.equal(depois.checkpoint.tentativas.filter(t=>t.microtask==='ler' && t.estado==='concluida').length,2);
  assert.equal((await prepararProximaMicrotask(req)).concluido,true);
  const registro=depois.checkpoint.tentativas.find(t=>t.id===reauditoria.id), parecer=registro.parecer;
  registro.parecer={...parecer,reason:'alterado'};salvarExecucao(consulta.dir,depois);
  await assert.rejects(()=>coletarEvidenciaCodex(req),/revalidação de fase/);
  registro.parecer=parecer;salvarExecucao(consulta.dir,depois);
  const evidencias=await coletarEvidenciaCodex(req);assert.equal(evidencias.aprovado,true);assert.equal(await evidenciaCodexVigente(req),true);
  const fecho=await concluirExecucaoCodex(req);assert.equal(fecho.fases[0].candidata,'ler');assert.equal(await fechoExecucaoVigente(req),true);
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});


for (const [completo, usaRef] of [[false,false],[true,false],[true,'sha'],[true,'branch'],[true,'checkout'],[true,'provador'],[true,'sabotagem']]) test(`E-160: valores do consumidor ${completo?'presentes':'ausentes'}${usaRef?' em referência '+usaRef:''}`,async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-contrato-fluxo-')),repo=join(d,'repo'),logs=join(d,'logs'),bin=join(d,'codex');mkdirSync(repo);mkdirSync(logs);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME','HII_CODEX_BIN'].map(k=>[k,process.env[k]]));const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim(),frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');process.env.HII_CODEX_BIN=bin;
  const frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));writeFileSync(join(repo,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'construir',rotulo:'Construir',quando:'sempre',papel:'implementador'}]}));
  writeFileSync(join(repo,'saida.js'),"module.exports = 'base';\n");writeFileSync(join(repo,'consumidor.js'),"const codigos = ['pt','en'];\n");
  writeFileSync(join(repo,'contrato.test.cjs'),"const {test}=require('node:test'); const assert=require('node:assert'); test('mantem contrato',()=>assert.ok(require('node:fs').existsSync('saida.js')));\n");
  git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const baseDoConsumidor=git('rev-parse','HEAD');git('branch','contrato',baseDoConsumidor);
  const checkoutExterno=join(d,'externo');
  if (usaRef==='checkout') {
   mkdirSync(checkoutExterno);execFileSync('git',['-C',checkoutExterno,'init','-q']);
   git('remote','add','origin','https://example.invalid/mesmo.git');
   execFileSync('git',['-C',checkoutExterno,'remote','add','origin','https://example.invalid/mesmo.git']);
   writeFileSync(join(checkoutExterno,'consumidor.js'),"const codigos = ['pt','en'];\n");
  }
  const aberta=await abrirExecucaoCodex(repo,'Ajustar saída',baseDoConsumidor),estado=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:estado.repo,objetivo:estado.objetivo,risco:'low',
   criterios:[{id:'teste',descricao:'testa arquivo',obrigatorio:true,comando:{binario:'node',argumentos:['--test','contrato.test.cjs'],diretorio:'.',timeoutMs:10000}}],
   microtasks:[{id:'editar',titulo:'editar',instrucao:'ajustar saída',agente:usaRef==='provador'?'chagas':'dumont',dependeDe:[],arquivos:['saida.js'],criterios:['teste']}],
   contratos:[{consumidor:'tela',arquivos:[usaRef==='checkout' ? '../externo/consumidor.js' : ['sha','branch'].includes(usaRef) ? `ref:${usaRef==='branch' ? 'contrato' : baseDoConsumidor}:consumidor.js` : 'consumidor.js'],campos:[{nome:'codigo',unidade:'nenhuma',formato:'string',significado:'idioma',valores:['pt','en']}],teste:'mantem contrato'}],
   rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  if (!usaRef && !completo) {
   const inexistente={...plano,contratos:[{...plano.contratos[0],arquivos:['nao-existe.js']}]};
   const semConsumidor=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:inexistente});assert.match(semConsumidor.pendencias.join(' '),/consumidor.*árvore/);
   const semTabela={...plano,contratos:undefined,microtasks:[{...plano.microtasks[0],instrucao:'Ajustar o contrato do consumidor'}]};
   const incompleto=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:semTabela});assert.match(incompleto.pendencias.join(' '),/contratos do consumidor/);
   await assert.rejects(()=>aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:incompleto.hash},{tty:true,lerFrase:async()=>frase}),/contratos do consumidor/);
   const justificado=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:{...semTabela,semContratos:'nenhum outro pacote usa esta saída'}});
   assert.doesNotMatch(justificado.pendencias.join(' '),/contratos do consumidor/);
  }
  if (usaRef==='checkout') {
   writeFileSync(join(checkoutExterno,'consumidor.js'),'x'.repeat(65537));
   const grande=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.match(grande.pendencias.join(' '),/até 65536 bytes/);
   writeFileSync(join(checkoutExterno,'consumidor.js'),"const codigos = ['pt','en'];\n");
   writeFileSync(join(d,'fora.js'),'não ler');symlinkSync(join(d,'fora.js'),join(checkoutExterno,'link.js'));
   const comLink={...plano,contratos:[{...plano.contratos[0],arquivos:['../externo/link.js']}]};
   const link=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano:comLink});assert.match(link.pendencias.join(' '),/arquivo regular/);
   execFileSync('git',['-C',checkoutExterno,'remote','set-url','origin','https://example.invalid/outro.git']);
   const outro=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.match(outro.pendencias.join(' '),/outro repositorio/);
   execFileSync('git',['-C',checkoutExterno,'remote','set-url','origin','https://example.invalid/mesmo.git']);
  }
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);
  let outroCommit;
  if (usaRef==='branch') {
   outroCommit=git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit-tree',git('write-tree'),'-p',baseDoConsumidor,'-m','referência avançou');
   git('update-ref','refs/heads/contrato',outroCommit);
   await assert.rejects(()=>aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase}),/referências mudaram/);
   git('update-ref','refs/heads/contrato',baseDoConsumidor);
  }
  if (usaRef==='checkout') {
   writeFileSync(join(checkoutExterno,'consumidor.js'),'conteúdo alterado');
   await assert.rejects(()=>aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase}),/referências mudaram/);
   writeFileSync(join(checkoutExterno,'consumidor.js'),"const codigos = ['pt','en'];\n");
  }
  await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  if (usaRef==='checkout') {
   writeFileSync(join(checkoutExterno,'consumidor.js'),'conteúdo posterior');assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
   const salvo=lerExecucao(repo,aberta.id), fotografia=salvo.estado.aprovacaoDoPlano.referenciasFixadas[0], original=fotografia.texto;
   fotografia.texto='adulterado';salvarExecucao(salvo.dir,salvo.estado);assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),false);
   fotografia.texto=original;salvarExecucao(salvo.dir,salvo.estado);assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
  }
  if (usaRef==='branch') {
   git('update-ref','refs/heads/contrato',outroCommit);assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
   const salvo=lerExecucao(repo,aberta.id), fixada=salvo.estado.aprovacaoDoPlano.referenciasFixadas[0];assert.equal(fixada.commit,baseDoConsumidor);
   fixada.commit=outroCommit;salvarExecucao(salvo.dir,salvo.estado);assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),false);
   fixada.commit=baseDoConsumidor;salvarExecucao(salvo.dir,salvo.estado);assert.equal(assinaturaDoPlanoVigente({raiz:repo,id:aberta.id}),true);
  }
  const prompts=join(d,'prompts.jsonl');
  writeFileSync(bin,`#!/usr/bin/env node\nconst fs=require('node:fs');let input='';process.stdin.on('data',x=>input+=x);process.stdin.on('end',()=>{fs.appendFileSync(${JSON.stringify(prompts)},JSON.stringify(input)+'\\n');if(process.argv.includes('read-only'))console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})}}));else{fs.writeFileSync('saida.js',${JSON.stringify(completo ? (usaRef==='sabotagem' ? "// eslint-disable\nmodule.exports = ['pt','en'];\n" : "module.exports = ['pt','en'];\n") : "module.exports = 'en';\n")});console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'editado'}}))}console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:2,cached_input_tokens:0,output_tokens:1}}))})\n`);chmodSync(bin,0o755);
  const req={raiz:repo,id:aberta.id,dirLog:logs};
  const preparada=await prepararProximaMicrotask(req);assert.match(preparada.prompt,/CONTRATOS DO CONSUMIDOR E FONTES DA ÁRVORE/);assert.match(preparada.prompt,/codigos/);
  assert.match(preparada.prompt,usaRef==='provador'?/Escreva testes que fixem/:/Implemente a saída de acordo/);
  if(usaRef==='provador')return;
  await despacharMicrotaskIsolada(req);await integrarPropostaCodex(req);await revisarMicrotaskAplicada(req);await concluirMicrotaskCodex(req);
  const evidencias=await coletarEvidenciaCodex(req);assert.equal(evidencias.criteriosAprovados,true);assert.equal(evidencias.valoresDosContratos.conferido,true);
  if (completo) {
   assert.deepEqual(evidencias.valoresDosContratos.divergencias,[]);assert.equal(evidencias.aprovado,true);assert.equal(await evidenciaCodexVigente(req),true);
   if(usaRef==='sabotagem') {await assert.rejects(()=>concluirExecucaoCodex(req),/anti-sabotagem/);assert.equal(lerExecucao(repo,aberta.id).estado.status,'EXECUTING');return;}
   const anteriores=readFileSync(prompts,'utf8').trim().split('\n').length;
   const gate=await executarGateDaExecucao({...req,spec:{id:'lattes'}});assert.equal(gate.veredito.verdict,'APPROVED');assert.equal(await gateDaExecucaoVigente(req),true);
   const entradas=readFileSync(prompts,'utf8').trim().split('\n').slice(anteriores).map(JSON.parse);
   assert.equal(entradas.length,gate.despachos.length+(gate.despachoConjunto?1:0));
   for(const entrada of entradas){assert.match(entrada,/CONTRATOS DO CONSUMIDOR E FONTES DA ÁRVORE/);assert.match(entrada,/consumidor.js/);assert.match(entrada,/codigos/);if(usaRef==='branch'||usaRef==='sha')assert.match(entrada,new RegExp(baseDoConsumidor));if(usaRef==='checkout')assert.doesNotMatch(entrada,/conteúdo posterior/);}
   const salvo=lerExecucao(repo,aberta.id);salvo.estado.revisoesCodex.at(-1).contratosHash='adulterado';salvarExecucao(salvo.dir,salvo.estado);assert.equal(await gateDaExecucaoVigente(req),false);
  } else {
   assert.match(evidencias.valoresDosContratos.divergencias.join(' '),/pt/);assert.equal(evidencias.aprovado,false);assert.equal(await evidenciaCodexVigente(req),false);
   await assert.rejects(()=>executarGateDaExecucao({...req,spec:{id:'lattes'}}),/evidência aprovada e vigente/);
  }
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});


test('preparação reaudita candidata de Provar com prova, não a atual sem prova',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-provar-selecao-')),repo=join(d,'repo');mkdirSync(repo);
 const antigos=Object.fromEntries(['MOTOR_HOME','XDG_CONFIG_HOME'].map(k=>[k,process.env[k]]));
 const git=(...a)=>execFileSync('git',a,{cwd:repo,encoding:'utf8'}).trim(),frase='frase longa apenas para teste';
 try {
  process.env.MOTOR_HOME=join(d,'estado');process.env.XDG_CONFIG_HOME=join(d,'config');
  const frases=[frase,frase];await definirChave({tty:true,lerFrase:async()=>frases.shift(),escrever:()=>{}});
  git('init','-q');mkdirSync(join(repo,'.motor'));
  writeFileSync(join(repo,'.motor','cadeia.json'),JSON.stringify({fases:[{id:'provar',rotulo:'Provar',quando:'sempre',especialista:'rondon',revalidarSe:'fingerprint-mudou'}]}));
  writeFileSync(join(repo,'a.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');git('checkout','-qb','trabalho');
  const aberta=await abrirExecucaoCodex(repo,'Ajustar arquivo',git('rev-parse','HEAD')),ab=lerExecucao(repo,aberta.id).estado;
  const plano={versao:1,id:aberta.id,sessaoId:aberta.id,repo:ab.repo,objetivo:ab.objetivo,risco:'low',
   criterios:[{id:'check',descricao:'verifica arquivo',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],
   microtasks:['atual','provador'].map(id=>({id,titulo:id,instrucao:'examinar arquivo',agente:'rondon',escopo:'read-only',dependeDe:[],arquivos:['a.txt'],criterios:['check']})),
   rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},garantias:[],semGarantias:'não toca garantias anteriores'};
  const draft=await registrarRascunhoCodex({raiz:repo,id:aberta.id,plano});assert.deepEqual(draft.pendencias,[]);
  await aprovarRascunhoAssinado({raiz:repo,id:aberta.id,hash:draft.hash},{tty:true,lerFrase:async()=>frase});
  const salvo=lerExecucao(repo,aberta.id),estado=salvo.estado,atual=await fingerprintDoTrabalho(repo);
  estado.status='EXECUTING';estado.checkpoint.feitas=['atual','provador'];estado.checkpoint.fingerprint=atual;
  estado.checkpoint.tentativas=[{id:'t1',microtask:'atual',estado:'concluida',tipo:'leitura',planoHash:estado.planoHash,fingerprint:atual},
   {id:'t2',microtask:'provador',estado:'concluida',tipo:'leitura',planoHash:estado.planoHash,fingerprint:'0'.repeat(64),exigeVermelho:true,provaVermelho:{ok:true}}];
  estado.vermelho=[{microtask:'provador',planoHash:estado.planoHash}];salvarExecucao(salvo.dir,estado);
  const req={raiz:repo,id:aberta.id},fase=(await diagnosticarFasesCodex(req)).fases[0];
  assert.equal(fase.vigencia.estado,'reauditoria-necessaria');
  assert.equal(fase.candidatas.find(c=>c.id==='atual').provaVermelho,false);
  const proxima=await prepararProximaMicrotask(req);assert.equal(proxima.reauditoria,true);assert.equal(proxima.microtask.id,'provador');
 } finally {for(const [k,v] of Object.entries(antigos))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(d,{recursive:true,force:true});}
});
