import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recomendar } from '../lib/modo.mjs'
import { gatilhoDoPlano, riscoDoTrabalho } from '../motor-core/lib/risco.mjs'
test('risco maior prevalece sobre arquivos de documentação', () => assert.equal(recomendar('alterar auth', ['README.md']).modo, 'gate'))
test('classifica concorrência e tenant', () => { assert.equal(recomendar('job com concorrência').modo, 'gate'); assert.equal(recomendar('endpoint com cache por tenant').modo, 'direto') })
test('negacao nao aciona migration', () => assert.notEqual(recomendar('ajustar cálculo sem migration').modo, 'gate'))
test('escopo vazio e conservador', () => assert.equal(recomendar('').modo, 'gate'))
test('documentação sem risco é simples', () => assert.equal(recomendar('corrigir texto', ['README.md']).modo, 'simples'))
test('negação não esconde risco depois de contraste', () => assert.equal(recomendar('ajustar relatorio sem migration mas alterar auth').modo, 'gate'))

test('E-286: negações afetam apenas o risco na mesma oração', () => {
 for (const frase of ['nao criar migration', 'nenhuma migration necessaria', 'evitar migration', 'fora: migration']) {
  assert.notEqual(recomendar(`ajustar o texto, ${frase}`).modo, 'gate', frase)
 }
 assert.equal(recomendar('criar migration para uma tabela').modo, 'gate')
 assert.equal(recomendar('Sem mexer na tela. Criar migration para uma coluna.').modo, 'gate')
 const sem = recomendar('ajustar serviço, sem migration nem indice')
 assert.notEqual(sem.modo, 'gate')
 assert.equal(sem.sinais.persistencia, undefined)
})

test('E-280: classificação e gatilho de plano reconhecem risco de concorrência', () => {
 const objetivo = 'cache com invalidacao por evento, cancelamento de consulta na saida do cliente e concorrencia'
 const plano = { objetivo, microtasks: [{ titulo: 'x', instrucao: 'y', arquivos: [] }] }
 assert.equal(recomendar(objetivo).modo, 'gate')
 assert.equal(gatilhoDoPlano(plano).ativo, true)
 for (const texto of ['abort do fetch ao desmontar', 'semaforo por empresa', 'coalescing de requisicoes']) assert.equal(riscoDoTrabalho({ textos: [texto] }).ativo, true, texto)
 assert.equal(recomendar('lease do worker').modo, 'gate')
 assert.equal(riscoDoTrabalho({ textos: ['trocar a cor do botao'] }).ativo, false)
})
