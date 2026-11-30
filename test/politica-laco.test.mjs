import { test } from 'node:test'
import assert from 'node:assert/strict'
import { freioDeVoltas, houveProgresso, gateLimpoNaArvore, testesQueMudaramDepoisDoVermelho } from '../motor-core/lib/politica-laco.mjs'

test('freio limita voltas sem progresso e total, mesmo sem contagem de progresso',()=>{
 assert.equal(freioDeVoltas({volta:20,teto:6,semProgresso:2}),null)
 assert.match(freioDeVoltas({volta:8,teto:6,semProgresso:6}),/sem progresso/)
 assert.match(freioDeVoltas({volta:31,teto:100}),/teto absoluto/)
 for(const args of [{volta:NaN,teto:6},{volta:2,teto:0},{volta:1,teto:6,semProgresso:-1}]) assert.throws(()=>freioDeVoltas(args),/inválido/)
})
test('progresso exige fato novo ou redução de achados abertos',()=>{
 const foto=(microtasks,criterios,abertos)=>({microtasks:new Set(microtasks),criterios:new Set(criterios),abertos})
 assert.deepEqual(houveProgresso(foto(['a'],['lint'],1),foto(['a'],['lint'],2)),[])
 assert.equal(houveProgresso(foto([],[],2),foto(['m'],['t'],1)).length,3)
 assert.throws(()=>houveProgresso(foto([],[],1),foto([],[],NaN)),/inválida/)
})
test('gate não reutiliza aprovação antiga após rodada posterior',()=>{
 const e={status:'REVIEWED',zambot:{historico:[{acao:'seguir',token:{fingerprint:'abc'}},{acao:'corrigir',token:{fingerprint:'abc'}}]}}
 assert.equal(gateLimpoNaArvore(e,'abc'),false)
 e.zambot.historico.pop(); assert.equal(gateLimpoNaArvore(e,'abc'),true); assert.equal(gateLimpoNaArvore(e,'outra'),false)
})
test('só reabre teste alterado se todos os problemas forem mudanças',()=>{
 assert.deepEqual(testesQueMudaramDepoisDoVermelho({verde:{resultados:[{estado:'mudou',microtask:'a'},{estado:'mudou',microtask:'a'},{estado:'verde'}]}}),['a'])
 assert.deepEqual(testesQueMudaramDepoisDoVermelho({verde:{resultados:[{estado:'mudou',microtask:'a'},{estado:'falhou',microtask:'b'}]}}),[])
})
