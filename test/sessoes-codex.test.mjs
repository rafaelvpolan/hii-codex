import { test } from 'node:test'
import assert from 'node:assert/strict'
import { medirRegistrosCodex, medirSessaoCodexArquivo, medirSessaoDescoberta } from '../lib/sessoes-codex.mjs'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const uso={input_tokens:100,cached_input_tokens:50,cache_write_input_tokens:0,output_tokens:10}
const evento=(type,payload)=>({type,payload})
const meta=evento('session_meta',{id:'sessao'})
const ctx=evento('turn_context',{root_turn_id:'turno',model:'gpt-6.1-sol'})
const registro=(id,u=uso)=>evento('token_usage_record',{session_id:'sessao',root_turn_id:'turno',response_id:id,usage:u})
const jsonl=items=>items.map(JSON.stringify).join('\n')
test('mede respostas da sessão Codex sem duplicar registros repetidos',()=>{
 const r=medirRegistrosCodex(jsonl([meta,ctx,registro('a'),registro('a'),registro('b')]))
 assert.equal(r.registrosValidos,true); assert.equal(r.respostas,2); assert.equal(r.custoEquivalenteApi.valorUsd,'0.00041')
})
test('não calcula total com conflitos, modelo desconhecido ou dados incompletos',()=>{
 for(const entradas of [[meta,ctx,registro('a'),registro('a',{...uso,output_tokens:11})],[meta,registro('a')],[meta,ctx,registro('a',{...uso,cache_write_input_tokens:1})],[meta,ctx,registro('a',{...uso,output_tokens:null})],[meta,ctx,registro('a'),evento('token_usage_record',{session_id:'outra',root_turn_id:'turno',response_id:'b',usage:uso})]]) {
  const r=medirRegistrosCodex(jsonl(entradas)); assert.equal(r.registrosValidos,false); assert.equal(r.custoEquivalenteApi,null)
 }
})


test('recusa registro sem identidade da sessão ou anterior aos metadados',()=>{
 for (const es of [[ctx,registro('a'),meta],[meta,ctx,evento('token_usage_record',{root_turn_id:'turno',response_id:'a',usage:uso})]]) {
  const r=medirRegistrosCodex(jsonl(es)); assert.equal(r.registrosValidos,false); assert.equal(r.custoEquivalenteApi,null)
 }
})


test('E-284: sessão sem registros não vira custo zero',()=>{
 for (const dados of ['',jsonl([meta,ctx])]) {
  const r=medirRegistrosCodex(dados)
  assert.equal(r.respostas,0);assert.equal(r.registrosValidos,false);assert.equal(r.custoEquivalenteApi,null)
  assert.ok(r.erros.some(e=>e.includes('nenhum registro de uso')))
 }
})


test('preserva tokens exatos quando a tarifa é desconhecida e rejeita totais conflitantes',()=>{
 const semTarifa=evento('turn_context',{root_turn_id:'turno',model:'modelo-sem-tarifa'});
 const r=medirRegistrosCodex(jsonl([meta,semTarifa,registro('a'),registro('a'),registro('b')]));
 assert.equal(r.custoEquivalenteApi,null);assert.equal(r.registrosValidos,false);
 assert.deepEqual(r.usoPorModelo,[{modelo:'modelo-sem-tarifa',respostas:2,input_tokens:'200',cached_input_tokens:'100',cache_write_input_tokens:'0',output_tokens:'20'}]);
 const invalido=medirRegistrosCodex(jsonl([meta,semTarifa,registro('a'),registro('a',{...uso,output_tokens:11})]));
 assert.equal(invalido.usoPorModelo,null);
});


test('soma tokens sem perder precisão mesmo além do limite de inteiro seguro',()=>{
 const grande={...uso,input_tokens:Number.MAX_SAFE_INTEGER,cached_input_tokens:0};
 const r=medirRegistrosCodex(jsonl([meta,ctx,registro('a',grande),registro('b',grande)]));
 assert.equal(r.custoEquivalenteApi,null);assert.equal(r.usoPorModelo[0].input_tokens,'18014398509481982');
});


test('seleciona arquivo por sessão e checkout exatos sem seguir links',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-medicao-sessao-')),repo=join(d,'repo'),outro=join(d,'outro'),arquivo=join(d,'sessao.jsonl'),link=join(d,'link');
 try {
  mkdirSync(repo);mkdirSync(outro);
  const metadados=evento('session_meta',{id:'sessao',cwd:repo});
  writeFileSync(arquivo,jsonl([metadados,ctx,registro('a')]));
  assert.equal(medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo}).usoPorModelo[0].input_tokens,'100');
  assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'outra',checkout:repo}),/identidade/);
  assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:outro}),/checkout/);
  symlinkSync(arquivo,link);assert.throws(()=>medirSessaoCodexArquivo({arquivo:link,sessao:'sessao',checkout:repo}),/link/);
  writeFileSync(arquivo,jsonl([metadados,metadados,ctx,registro('a')]));assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo}),/repetida/);
  writeFileSync(arquivo,jsonl([metadados,ctx,registro('a')])+'\n{');assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo}),/JSON inválido/);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('descobre sessão por ID exato e recusa ambiguidade ou busca incompleta',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-busca-sessao-')),repo=join(d,'repo'),sessoes=join(d,'sessions'),sub=join(sessoes,'2026','11','30'),id='00000000-0000-4000-8000-000000000001',outro='00000000-0000-4000-8000-000000000002';
 try {
  mkdirSync(repo);mkdirSync(sub,{recursive:true});const metadados=evento('session_meta',{id,cwd:repo});
  const r=evento('token_usage_record',{session_id:id,root_turn_id:'turno',response_id:'resposta',usage:uso});
  const arquivo=join(sub,`rollout-2026-11-30T00-00-00-${id}_${outro}.jsonl`);writeFileSync(arquivo,jsonl([metadados,ctx,r]));
  assert.equal(medirSessaoDescoberta({diretorio:sessoes,sessao:id,checkout:repo}).usoPorModelo[0].input_tokens,'100');
  assert.throws(()=>medirSessaoDescoberta({diretorio:sessoes,sessao:outro,checkout:repo}),/identidade/);
  assert.throws(()=>medirSessaoDescoberta({diretorio:sessoes,sessao:id,checkout:repo,limiteEntradas:1}),/limite/);
  const duplicado=join(sub,`rollout-2026-11-30T01-00-00-${id}.jsonl`);writeFileSync(duplicado,jsonl([metadados,ctx,r]));
  assert.throws(()=>medirSessaoDescoberta({diretorio:sessoes,sessao:id,checkout:repo}),/mais de um/);
  rmSync(duplicado);symlinkSync(repo,join(sessoes,'atalho'));assert.throws(()=>medirSessaoDescoberta({diretorio:sessoes,sessao:id,checkout:repo}),/link simbólico/);
 } finally {rmSync(d,{recursive:true,force:true})}
});


test('checkout removido exige caminho registrado explícito e igualdade literal',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-sessao-encerrada-')),repo=join(d,'posto'),arquivo=join(d,'sessao.jsonl');mkdirSync(repo);
 try {
  writeFileSync(arquivo,jsonl([evento('session_meta',{id:'sessao',cwd:repo}),ctx,registro('a')]));rmSync(repo,{recursive:true});
  assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo}),/não pôde ser confirmado/);
  const r=medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo,checkoutEncerrado:true});assert.equal(r.verificacaoCheckout,'caminho-registrado');assert.equal(r.usoPorModelo[0].input_tokens,'100');
  assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo+'-outro',checkoutEncerrado:true}),/não corresponde/);
  symlinkSync(join(d,'ausente'),repo);assert.throws(()=>medirSessaoCodexArquivo({arquivo,sessao:'sessao',checkout:repo,checkoutEncerrado:true}),/não deve ser link/);
 } finally {rmSync(d,{recursive:true,force:true})}
});
