import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularCusto, somarCustos, estimarEquivalenteApi } from '../lib/custos.mjs'
test('entrada em cache não é contada duas vezes', () => {
  assert.equal(calcularCusto({input_tokens: 1000000, cached_input_tokens: 500000, cache_write_input_tokens: 0, output_tokens: 1000000}, {entrada: 2, cache: 1, saida: 4}), 5.5)
})
test('preço ou uso desconhecido não vira zero', () => {
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 0, output_tokens: 1}, null), null)
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 0, output_tokens: 1}, {entrada: 2, cache: 1, saida: 4}), null)
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 2, output_tokens: 1}, {entrada: 2, cache: 1, saida: 4}), null)
  assert.equal(calcularCusto({input_tokens: 1, cached_input_tokens: 0, output_tokens: 1, cache_write_input_tokens: 1}, {entrada: 2, cache: 1, saida: 4}), null)
  assert.equal(somarCustos([1, null]), null)
  assert.equal(somarCustos([0.1, 0.2]), 0.1 + 0.2)
})

test('equivalente por tokens usa aritmética decimal e tabela explícita', () => {
 const x=estimarEquivalenteApi({input_tokens:100000, cached_input_tokens:40000, cache_write_input_tokens:0, output_tokens:10000},'gpt-6.1-sol')
 assert.equal(x.valorUsd,'0.224'); assert.equal(x.tipo,'equivalente_api_padrao')
 assert.equal(estimarEquivalenteApi({input_tokens:1,cached_input_tokens:1,cache_write_input_tokens:0,output_tokens:0},'gpt-6.2-sol').valorUsd,'0.0000001')
})
test('não estima quando tarifa, cache ou faixa por requisição é desconhecida', () => {
 const u={input_tokens:1,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:1}
 assert.equal(estimarEquivalenteApi(u,'modelo-desconhecido'),null)
 assert.equal(estimarEquivalenteApi(u,'toString'),null)
 assert.equal(estimarEquivalenteApi({...u,cache_write_input_tokens:1},'gpt-6.1-sol'),null)
 assert.equal(estimarEquivalenteApi({...u,input_tokens:272001},'gpt-6.1-sol'),null)
})


test('soma equivalentes sem arredondar e não esconde parcela desconhecida', async () => {
 const { somarEquivalentesApi } = await import('../lib/custos.mjs')
 const a={tipo:'equivalente_api_padrao',modelo:'m',fonte:'f',tarifaObservadaEm:'d',valorUsd:'0.00000001'}
 assert.equal(somarEquivalentesApi([a,a,{...a,valorUsd:'0.99999999'}]).valorUsd,'1.00000001')
 assert.equal(somarEquivalentesApi([a,null]),null)
 assert.equal(somarEquivalentesApi([a,{...a,modelo:'outro'}]),null)
 assert.equal(somarEquivalentesApi([{...a,valorUsd:'0.000000001'}]),null)
 assert.equal(somarEquivalentesApi([]),null)
})


test('resume somente despachos identificados com tokens e modelos verificáveis',async()=>{
 const {resumirEquivalenteDeAgentes}=await import('../lib/custos.mjs')
 const usage={input_tokens:1000,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:100}
 const a={sessionId:'s1',modeloSolicitado:'gpt-6.1-sol',usage},b={sessionId:'s2',modeloSolicitado:'gpt-6.2-sol',usage}
 const r=resumirEquivalenteDeAgentes([a,b]);assert.equal(r.completo,true);assert.equal(r.valorUsd,'0.006');assert.equal(r.componentes.length,2);assert.equal(r.tipo,'equivalente_api_padrao_despachos')
 for(const x of [[a,{...b,sessionId:'s1'}],[a,{...b,sessionId:null}],[a,{...b,usage:null}],[a,{...b,modeloSolicitado:'desconhecido'}],[]]) {
  const incompleto=resumirEquivalenteDeAgentes(x);assert.equal(incompleto.completo,false);assert.equal(incompleto.valorUsd,null)
 }
})


test('freio de equivalente só compara despachos conhecidos e explicita que não é rígido',async()=>{
 const {avaliarLimiteEquivalente}=await import('../lib/custos.mjs')
 const usage={input_tokens:1000,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:100}
 const a={sessionId:'s1',modeloSolicitado:'gpt-6.1-sol',usage}
 assert.equal(avaliarLimiteEquivalente([],'0.003').permitir,true)
 const atingiu=avaliarLimiteEquivalente([a],'0.003');assert.equal(atingiu.permitir,false);assert.equal(atingiu.gastoEquivalenteUsd,'0.003');assert.equal(atingiu.limiteRigido,false)
 assert.equal(avaliarLimiteEquivalente([a],'0.00300001').permitir,true)
 assert.equal(avaliarLimiteEquivalente([{...a,usage:null}],'1').permitir,false)
 assert.throws(()=>avaliarLimiteEquivalente([],0.1),/inválido/);assert.throws(()=>avaliarLimiteEquivalente([],'0'),/positivo/)
})


test('estouro numérico não é apresentado como custo válido',()=>{
 const usage={input_tokens:Number.MAX_SAFE_INTEGER,cached_input_tokens:0,cache_write_input_tokens:0,output_tokens:0};
 assert.equal(calcularCusto(usage,{entrada:Number.MAX_VALUE,cache:0,saida:0}),null);
 assert.equal(somarCustos([Number.MAX_VALUE,Number.MAX_VALUE]),null);
});
