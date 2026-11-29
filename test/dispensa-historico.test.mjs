import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarPlano } from '../motor-core/lib/contrato.mjs'
import { semFasesDispensadas, linhasDaDispensa } from '../motor-core/lib/dispensa-de-fase.mjs'

const base={versao:1,id:'x',sessaoId:'x',repo:'o/r',objetivo:'implementar função',risco:'low',criterios:[{id:'c1',descricao:'teste',obrigatorio:true,comando:{binario:'node',argumentos:['-v'],diretorio:'.',timeoutMs:1000}}],microtasks:[{id:'a',titulo:'implementar',instrucao:'implementar função',agente:'executor',arquivos:['a.mjs'],dependeDe:[],criterios:['c1']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'}}
const aplicaveis=[{fase:{id:'desenhar'}},{fase:{id:'blindar'}},{fase:{id:'construir'}}]

test('E-281: plano aceita dispensa justificada e preserva outras fases',()=>{
 const plano={...base,dispensaDeFase:[{fase:'desenhar',motivo:'contrato já documentado no plano'}]}
 assert.doesNotThrow(()=>validarPlano(plano))
 assert.deepEqual(semFasesDispensadas(aplicaveis,plano).map(x=>x.fase.id),['blindar','construir'])
 assert.match(linhasDaDispensa(plano).join('\n'),/contrato já documentado/)
})

test('E-281: consumidores recusam dispensas inválidas mesmo sem validador anterior',()=>{
 for(const dispensa of [
  [{fase:'construir',motivo:'não quero executar a construção'}],
  [{fase:'desenhar',motivo:''}],
  [{fase:'desenhar',motivo:'justificativa válida'},{fase:'Desenhar',motivo:'justificativa repetida'}],
  'desenhar',
 ]) {
  assert.throws(()=>validarPlano({...base,dispensaDeFase:dispensa}))
  assert.throws(()=>semFasesDispensadas(aplicaveis,{dispensaDeFase:dispensa}),/dispensaDeFase/)
 }
})
