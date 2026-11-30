import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparar } from '../arena/codex/comparar.mjs'
const arvore='a'.repeat(64)
const base = { arvoreFinal:arvore, integridadeGit:true, ok:true, caso:'simples-1', base:'abc', pedidoHash:'p', modelo:'m', configHash:'c', isolamento:'validado', tempoMs:10, custoUsd:null, gate:{executado:true, passou:true, comandoHash:'g',fingerprint:arvore,arvoreEstavel:true}, juiz:{cego:true,inteligencia:8,qualidade:9,fingerprint:arvore} }
test('aceita par com custo desconhecido sem inventar zero', () => {
 const r = comparar({...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore}}, {...base,competidor:'codex-puro'})
 assert.equal(r.valido,true); assert.equal(r.custoUsd.hii,null)
})
test('recusa base diferente, isolamento não validado e gate diferente', () => {
 const r = comparar({...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore}}, {...base,competidor:'codex-puro',base:'outra',isolamento:'ausente',gate:{executado:true,comandoHash:'outro'}})
 assert.equal(r.valido,false); assert.ok(r.problemas.length >= 3)
})

test('compara equivalentes somente com mesma tarifa e sem confundir cobrança real', () => {
 const preco={tipo:'equivalente_api_padrao',modelo:'m',fonte:'https://example.test',tarifaObservadaEm:'2026-11-28',valorUsd:'0.001'}
 const a={...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore},custoEquivalenteApi:preco}, b={...base,competidor:'codex-puro',custoEquivalenteApi:{...preco,valorUsd:'0.002'}}
 const r=comparar(a,b); assert.equal(r.custoEquivalenteApi.hii,'0.001'); assert.equal(r.custoUsd.hii,null)
 assert.equal(comparar(a,{...b,custoEquivalenteApi:{...preco,tarifaObservadaEm:'2026-11-27'}}).custoEquivalenteApi,null)
})

test('recusa comparação quando a execução do ciclo não foi comprovada', () => {
 const r=comparar({...base,competidor:'hii-codex'}, {...base,competidor:'codex-puro'})
 assert.equal(r.valido,false); assert.ok(r.problemas.includes('execução do ciclo completo não comprovada'))
})


test('recusa notas de avaliação fora da escala', () => {
 const a={...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore}}, b={...base,competidor:'codex-puro',juiz:{cego:true,inteligencia:11,qualidade:-1}}
 const r=comparar(a,b); assert.equal(r.valido,false); assert.ok(r.problemas.some(p=>p.includes('fora da escala')))
})


test('recusa comparação quando o competidor não terminou', () => {
 const a={...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore}}, b={...base,competidor:'codex-puro',ok:false}
 const r=comparar(a,b); assert.equal(r.valido,false); assert.ok(r.problemas.includes('execução do competidor não concluída'))
})


test('comparador recusa gate, juiz ou evidência de outra árvore',()=>{
 const a={...base,competidor:'hii-codex',motor:{cicloComprovado:true,evidenciaHash:'e',fingerprint:arvore}}, b={...base,competidor:'codex-puro'}
 for(const diferente of [
  {...b,arvoreFinal:'b'.repeat(64)},
  {...b,integridadeGit:false},
  {...b,gate:{...b.gate,fingerprint:'b'.repeat(64)}},
  {...b,gate:{...b.gate,arvoreEstavel:false}},
  {...b,juiz:{...b.juiz,fingerprint:'b'.repeat(64)}},
 ]) assert.equal(comparar(a,diferente).valido,false)
 assert.equal(comparar({...a,motor:{...a.motor,fingerprint:'b'.repeat(64)}},b).valido,false)
});
