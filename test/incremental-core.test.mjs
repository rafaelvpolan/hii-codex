import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lentesDaRodadaConvergente, lotesDaRodadaConvergente } from '../motor-core/lib/incremental.mjs'
const lentes=[{id:'qualidade',criterio:true},{id:'seguranca',quando:'auth'}]
test('sem revisão anterior completa não pula nenhuma lente',()=>{
 for(const anterior of [null,{porLente:[]},{porLente:[{lente:'qualidade',verdict:'APPROVED'}]},{porLente:[{lente:'qualidade',verdict:'APPROVED'},{lente:'seguranca',verdict:'INVALIDO'}]},{porLente:[{lente:'qualidade',verdict:'APPROVED'},{lente:'seguranca',verdict:'APPROVED'},{lente:'seguranca',verdict:'INVALIDO'}]}]) {
  const r=lentesDaRodadaConvergente(lentes,{anterior,abertos:[],arquivosDoReparo:['docs.md']}); assert.equal(r.lentes.length,2);assert.deepEqual(r.puladas,[])
 }
})
test('reparo mantém lote relacionado a achado aberto e não ignora achado sem arquivo',()=>{
 const lotes=[{arquivos:['a.js']},{arquivos:['b.js']},{arquivos:['c.js']}]
 const r=lotesDaRodadaConvergente(lotes,{arquivosDoReparo:['a.js'],abertos:[{arquivos:['b.js']}]});assert.deepEqual(r.julgar,[lotes[0],lotes[1]])
 const incompleto=lotesDaRodadaConvergente(lotes,{arquivosDoReparo:['a.js'],abertos:[{arquivos:[]}]});assert.equal(incompleto.julgar.length,3)
})
