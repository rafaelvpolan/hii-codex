import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recomendar } from '../lib/modo.mjs'
test('risco maior prevalece sobre arquivos de documentação', () => assert.equal(recomendar('alterar auth', ['README.md']).modo, 'gate'))
test('classifica concorrência e tenant', () => { assert.equal(recomendar('job com concorrência').modo, 'gate'); assert.equal(recomendar('endpoint com cache por tenant').modo, 'direto') })
test('negacao nao aciona migration', () => assert.notEqual(recomendar('ajustar cálculo sem migration').modo, 'gate'))
test('escopo vazio e conservador', () => assert.equal(recomendar('').modo, 'gate'))
test('documentação sem risco é simples', () => assert.equal(recomendar('corrigir texto', ['README.md']).modo, 'simples'))
test('negação não esconde risco depois de contraste', () => assert.equal(recomendar('ajustar relatorio sem migration mas alterar auth').modo, 'gate'))
