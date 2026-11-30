import { test } from 'node:test'
import assert from 'node:assert/strict'
import { medirUsoDoCheckpoint, resumirMedicoesDeTentativas } from '../motor-core/lib/medicao-sessao-codex.mjs'

const uso=(modelo,input)=>({modelo,input_tokens:input,cached_input_tokens:'0',cache_write_input_tokens:'0',output_tokens:'1'})
const custo=(modelo,valorUsd)=>({tipo:'equivalente_api_padrao',modelo,valorUsd,fonte:'fonte',tarifaObservadaEm:'2026-11-28'})
const med=(sessao,modelo,input,preco)=>({sessao,usoPorModelo:[uso(modelo,input)],custoEquivalenteApi:preco})

test('soma tokens e equivalentes de modelos distintos com precisão decimal',()=>{
 const r=resumirMedicoesDeTentativas([med('a','m1','9007199254740991',custo('m1','0.00000001')),med('b','m1','9007199254740991',custo('m1','0.00000002')),med('c','m2','10',custo('m2','1.5'))]);
 assert.equal(r.completoTentativasRegistradas,true);assert.equal(r.usoPorModelo[0].input_tokens,'18014398509481982');assert.equal(r.equivalenteApi.valorUsd,'1.50000003');assert.equal(r.equivalenteApi.componentes.length,3);
})
test('não declara total quando falta sessão, há duplicação ou dados inválidos',()=>{
 const x=med('a','m1','1',custo('m1','0.1'));
 for(const [dados,problemas] of [[[x,x],[]],[[x],['falha']],[[{...x,usoPorModelo:null}],[]],[[{...x,usoPorModelo:[uso('m','-1')]}],[]],[[],[]]]) {
  const r=resumirMedicoesDeTentativas(dados,problemas);assert.equal(r.completoTentativasRegistradas,false);assert.equal(r.usoPorModelo,null);assert.equal(r.equivalenteApi,null);
 }
 const semPreco=resumirMedicoesDeTentativas([{...x,custoEquivalenteApi:null}]);assert.equal(semPreco.completoTentativasRegistradas,true);assert.equal(semPreco.usoPorModelo[0].input_tokens,'1');assert.equal(semPreco.equivalenteApi,null);
})


test('usa o evento do adaptador efêmero sem inventar modelo ou campos ausentes',()=>{
 const m=medirUsoDoCheckpoint({sessionId:'s',modeloSolicitado:null,usage:{input_tokens:20,cached_input_tokens:3,output_tokens:2}});
 assert.equal(m.fonteUso,'checkpoint-adaptador');assert.equal(m.usoPorModelo[0].modelo,null);assert.equal(m.usoPorModelo[0].cache_write_input_tokens,null);assert.equal(m.custoEquivalenteApi,null);
 const r=resumirMedicoesDeTentativas([m]);assert.equal(r.usoPorModelo[0].input_tokens,'20');assert.equal(r.usoPorModelo[0].cache_write_input_tokens,null);assert.equal(r.equivalenteApi,null);
 assert.equal(medirUsoDoCheckpoint({usage:{input_tokens:1,cached_input_tokens:2,output_tokens:3}}).usoPorModelo,null);
});
