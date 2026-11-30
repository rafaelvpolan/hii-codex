import { test } from 'node:test'
import assert from 'node:assert/strict'
import { medirRegistrosCodex } from '../lib/sessoes-codex.mjs'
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
