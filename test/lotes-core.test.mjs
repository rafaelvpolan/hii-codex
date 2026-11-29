import { test } from 'node:test'
import assert from 'node:assert/strict'
import { piorVeredito, aplicarCobertura, consolidarLotes } from '../motor-core/lib/lotes.mjs'
import { decidirPeloVeredito, validarVeredito, schemaDoVeredito } from '../motor-core/lib/zambot.mjs'

test('ausência ou valor inválido não aprova e BLOCKED prevalece', () => {
 assert.throws(()=>piorVeredito([]),/nenhum veredito/); assert.throws(()=>piorVeredito([{verdict:'INVALIDO'}]),/invalido/); assert.equal(piorVeredito([{verdict:'INVALIDO'},{verdict:'BLOCKED'}]),'BLOCKED')
})
test('produção não vista impede aprovação, inclusive com classificação ausente', () => {
 const v={verdict:'APPROVED',reason:'ok'}
 const incompleto=aplicarCobertura(v,{naoVistos:['src/a.ts']}); assert.equal(incompleto.verdict,'CONDITIONAL'); assert.equal(decidirPeloVeredito({zambot:{voltas:0,ultimaAssinatura:''}},incompleto).acao,'parar')
 assert.equal(aplicarCobertura(v,{naoVistos:['test/a.test.ts'],producaoNaoVista:[]}).verdict,'APPROVED')
})
test('consolidação preserva pior lote e perguntas', () => {
 const x=consolidarLotes([{verdict:'APPROVED',reason:'ok'},{verdict:'BLOCKED',reason:'quebra',criterio:'c-erro',questions:[{q:'qual?'}]}])
 assert.equal(x.verdict,'BLOCKED'); assert.match(x.reason,/quebra/); assert.equal(x.questions.length,1)
})

test('reprovação exige critério conhecido e achado de correção pede reparo', () => {
 assert.throws(()=>validarVeredito({verdict:'BLOCKED',reason:'falhou'},['c-erro']),/criterio/)
 assert.throws(()=>validarVeredito({verdict:'BLOCKED',reason:'falhou',criterio:'c-desconhecido'},['c-erro']),/nenhum criterio/)
 const r=decidirPeloVeredito({zambot:{voltas:0,ultimaAssinatura:''}},{verdict:'CONDITIONAL',reason:'erro concreto',criterio:'c-erro'},{correcao:['c-erro']})
 assert.equal(r.acao,'corrigir')
})

test('schema Codex evita condicionais e valida BLOCKED localmente', () => {
 const schema=schemaDoVeredito(['c-erro']); assert.equal('if' in schema,false); assert.equal('then' in schema,false)
 assert.throws(()=>validarVeredito({verdict:'BLOCKED',reason:'erro',criterio:'',questions:[]},['c-erro']),/criterio/)
})

test('veredito ausente ou desconhecido não vira aprovação condicional',()=>{
 for(const verdict of [undefined,'', 'INVENTADO', 42]) {
  const v={verdict,reason:'resultado sem prova',criterio:'',questions:[]}
  assert.throws(()=>validarVeredito(v,['c-erro']),/veredito ausente ou invalido/)
  assert.equal(decidirPeloVeredito({zambot:{voltas:0,ultimaAssinatura:''}},v).acao,'parar')
  assert.equal(decidirPeloVeredito({zambot:{voltas:0,ultimaAssinatura:''}},v,{bloqueioSoDecidido:true}).acao,'parar')
 }
})
