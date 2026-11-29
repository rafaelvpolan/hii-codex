import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dispensarGateNoModoExecucao, faseDispensada, registroDeGateAuditado } from '../motor-core/lib/modo-execucao.mjs'

test('dispensa registra estado distinto de aprovação e preserva o fingerprint',()=>{
 const estado={diario:[]}, env={MOTOR_SO_EXECUCAO:'1'}; assert.throws(()=>dispensarGateNoModoExecucao(estado,'abc123',{}),/exige modo/); assert.equal(dispensarGateNoModoExecucao(estado,'abc123',env),true)
 const h=estado.zambot.historico[0]; assert.equal(h.verdict,'DISPENSADO'); assert.equal(h.origem,'so-execucao'); assert.equal(h.token.fingerprint,'abc123')
 assert.equal(dispensarGateNoModoExecucao(estado,'abc123',env),false)
 assert.equal(faseDispensada({id:'desenhar'},{}),false)
 assert.equal(faseDispensada({id:'desenhar'},{MOTOR_SO_EXECUCAO:'1'}),true)
})


test('registro legado de dispensa nunca é classificado como revisão auditada',()=>{
 assert.equal(registroDeGateAuditado({origem:'so-execucao',verdict:'APPROVED'}),false)
 assert.equal(registroDeGateAuditado({origem:'so-execucao',verdict:'DISPENSADO'}),false)
 assert.equal(registroDeGateAuditado({origem:'auditor',verdict:'APPROVED'}),true)
 assert.equal(registroDeGateAuditado({verdict:'APPROVED'}),false)
 assert.equal(registroDeGateAuditado(null),false)
})
