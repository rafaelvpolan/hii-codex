import test from 'node:test'
import assert from 'node:assert/strict'
import { registroDoAgente } from '../motor-core/lib/medicao.mjs'
import { estimarRodadaCodex } from '../motor-core/lib/medicao-total.mjs'
const uso = n => ({input_tokens:n,cached_input_tokens:0,output_tokens:0,cache_write_input_tokens:0})
const agente = (sessionId, ms, tokens, extras={}) => ({sessionId,ms,ok:true,especialista:'executor',modeloSolicitado:'gpt-6.1-sol',effortSolicitado:'medium',usage:uso(tokens),...extras})
const tarefa = {id:'m1',agente:'executor',modelo:'gpt-6.1-sol',effort:'medium'}
test('E-250: mediana de duração e equivalente usa modelo, esforço e sessões distintos',()=>{
 const historico=[{id:'a',agentes:[agente('a',100,1),agente('b',300,2),agente('c',500,9),agente('fora',1,1,{effortSolicitado:'high'})]}]
 const r=estimarRodadaCodex({microtasks:[tarefa],historico})
 assert.equal(r.porMicrotask[0].amostras,3);assert.equal(r.total.ms,300)
 assert.equal(r.total.equivalenteApiUsd,'0.000004');assert.equal(r.total.custoFaturadoUsd,null);assert.equal(r.total.completo,false)
})
test('E-250: custo desconhecido, histórico ausente e sessões repetidas não viram zero',()=>{
 const repetido=agente('repetido',100,1)
 const r=estimarRodadaCodex({microtasks:[tarefa],historico:[{agentes:[repetido,repetido,agente('sem-uso',400,1,{usage:null})]}]})
 assert.equal(r.porMicrotask[0].amostras,1);assert.equal(r.total.ms,400);assert.equal(r.total.equivalenteApiUsd,null)
 const ausente=estimarRodadaCodex({microtasks:[{...tarefa,modelo:'outro'}],historico:[{agentes:[repetido]}]})
 assert.equal(ausente.total.ms,null);assert.deepEqual(ausente.semHistorico,['m1'])
})
test('E-250: mediana monetária de amostras pares preserva precisão decimal',()=>{
 const r=estimarRodadaCodex({microtasks:[tarefa],historico:[{agentes:[agente('a',100,1),agente('b',200,2)]}]})
 assert.equal(r.total.ms,150);assert.equal(r.total.equivalenteApiUsd,'0.000003')
 assert.equal(estimarRodadaCodex({microtasks:[tarefa],historico:[{id:'x',agentes:[agente('a',100,1)]}],excluirId:'x'}).total.ms,null)
})

test('E-250: registro de despacho fornece modelo e esforço para a estimativa',()=>{
 const r=registroDoAgente({especialista:'executor'},agente('sessao',250,10))
 assert.equal(r.effortSolicitado,'medium')
 const estimativa=estimarRodadaCodex({microtasks:[tarefa],historico:[{agentes:[r]}]})
 assert.equal(estimativa.total.ms,250);assert.equal(estimativa.total.equivalenteApiUsd,'0.00002')
})
