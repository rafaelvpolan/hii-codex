import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modoDaDecisao, PERGUNTAS_DE_RISCO, segundaOpiniaoDaLente, schemaDaDecisao } from '../motor-core/lib/decisao.mjs'
const p={raiz:'/tmp/projeto',dir:'/tmp/logs',m:{id:'m',titulo:'ajuste',arquivos:['a.js']},plano:{objetivo:'corrigir'}}
const respostas=valor=>Object.fromEntries(Object.keys(PERGUNTAS_DE_RISCO).map(id=>[id,valor]))
test('modo desligado não despacha e configuração inválida é recusada',async()=>{
 let chamadas=0;const r=await segundaOpiniaoDaLente(p,{env:{},despachar:()=>{chamadas++}})
 assert.equal(r.acrescentar,false);assert.equal(chamadas,0);assert.throws(()=>modoDaDecisao({MOTOR_DECISAO:'errado'}),/inválido/)
})
test('Codex só acrescenta revisão; sombra registra sem ativar',async()=>{
 const arr=respostas(false);arr.concorrencia=true
 let req;const despachar=async r=>{req=r;return {ok:true,estruturado:arr,usage:{input_tokens:3}}}
 const sombra=await segundaOpiniaoDaLente(p,{env:{MOTOR_DECISAO:'sombra'},despachar})
 assert.equal(sombra.acrescentar,false);assert.equal(sombra.registro.teriaAcrescentado,true)
 const aplicado=await segundaOpiniaoDaLente(p,{env:{MOTOR_DECISAO:'aplicar'},despachar})
 assert.equal(aplicado.acrescentar,true);assert.equal(req.spec.escopo,'read-only');assert.deepEqual(req.schema,schemaDaDecisao())
})
test('erro ou resposta incompleta pede revisão preventiva no modo aplicar',async()=>{
 for(const r of [{ok:false,motivo:'erro'}, {ok:true,estruturado:{acesso:false}}]) {
  const x=await segundaOpiniaoDaLente(p,{env:{MOTOR_DECISAO:'aplicar'},despachar:async()=>r})
  assert.equal(x.acrescentar,true);assert.match(x.motivos[0],/preventiva/)
 }
})


test('falha de resposta preserva uso conhecido',async()=>{
 const x=await segundaOpiniaoDaLente(p,{env:{MOTOR_DECISAO:'aplicar'},despachar:async()=>({ok:true,estruturado:{acesso:false},usage:{input_tokens:42},custoEquivalenteApi:{valorUsd:'0.1'}})})
 assert.equal(x.acrescentar,true);assert.equal(x.registro.codex.usage.input_tokens,42);assert.equal(x.registro.codex.custoEquivalenteApi.valorUsd,'0.1')
})
