import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decidirModoDeExecucao, explicarModo, estimarRodada } from '../motor-core/lib/modo.mjs'

const plano = { risco: 'low', microtasks: [{ id: 'm1' }], criterios: [{ id: 'teste', obrigatorio: true, comando: 'npm test' }] }
const contexto = { plano, fases: ['construir'], modeloExecutor: 'gpt-6.1-sol', modeloJuiz: 'gpt-6.1-sol' }

test('modo não pressupõe custo faturado nem permite ciclo automático com teto não verificável', () => {
 const resultado = decidirModoDeExecucao(contexto)
 assert.equal(resultado.modo, 'manual')
 assert.equal(resultado.estimativa.usd, null)
 assert.match(explicarModo(resultado), /custo desconhecido/)
 assert.equal(estimarRodada(plano, { modelosDasLentes: ['gpt-6.1-sol'] }).rodada.alto, null)
})

test('modo preserva as lentes e os motivos de risco ao negar ciclo automático', () => {
 const resultado = decidirModoDeExecucao({ ...contexto, plano: { ...plano, risco: 'high' }, fases: ['blindar'], reguaTocada: ['package.json'] })
 assert.equal(resultado.lentes, 3)
 assert.ok(resultado.porque.some(x => x.includes('risco declarado')))
 assert.ok(resultado.porque.some(x => x.includes('package.json')))
 assert.ok(resultado.porque.some(x => x.includes('limite monetario')))
})

test('estimativa identifica desenho sem inventar quantidade de passadas', () => {
 const plano={microtasks:[{id:'desenhar-1'},{id:'implementar'},{id:'contrato',agente:'projetista'}]}
 const r=estimarRodada(plano,{modelosDasLentes:['modelo'],projetistas:new Set(['projetista'])})
 assert.equal(r.desenhos,2); assert.equal(r.despachos,1); assert.equal(r.passadasDoDesenhar,null); assert.equal(r.agentesEstimados,null)
 assert.equal(r.rodada.esperado,null)
})


test('recomendação de execução aponta comandos existentes sem prometer ciclo automático',()=>{
 const resultado=decidirModoDeExecucao(contexto), texto=explicarModo(resultado);
 assert.match(texto,/proxima --execucao <id>/);assert.match(texto,/gate --execucao <id>/);
 assert.doesNotMatch(texto,/hii rodar|hii revisar|hii zambot|sem agente|certificar ou parar/);
});
