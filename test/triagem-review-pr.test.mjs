import test from 'node:test'
import assert from 'node:assert/strict'
import { classificar, aplicarFaixa, contarAgentes, categoriaDoArquivo } from '../skills/hii-review-pr/triagem.mjs'

const arquivo = (path, additions, deletions = 0) => ({ path, additions, deletions })
const diff = (path, linhas = ['const x = 1']) => `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -0,0 +1,${linhas.length} @@\n${linhas.map(l => `+${l}`).join('\n')}\n`
const classifica = (arquivos, extra = {}, opcoes = {}) => classificar({ titulo: 'ajuste', corpo: '', arquivos, diff: arquivos.map(a => diff(a.path)).join(''), ...extra }, opcoes)
test('E-218: seleção proporcional de lentes para documentação, produção e risco', () => {
  const docs = classifica([arquivo('README.md', 10)])
  assert.equal(docs.faixa, 'leve'); assert.equal(docs.lentes.length, 0)
  const leve = classifica([arquivo('src/report/format.ts', 40, 20)])
  assert.equal(leve.faixa, 'leve'); assert.deepEqual(leve.lentes.map(l => l.id), ['qualidade'])
  assert.equal(classifica([arquivo('src/report/format.ts', 61)]).faixa, 'media')
  const dados = classifica([arquivo('db/migrations/nova.sql', 12)])
  assert.equal(dados.faixa, 'pesada'); assert.ok(dados.lentes.some(l => l.id === 'dados'))
  assert.ok(dados.lentes.every(l => l.modelo === 'padrao-cli-codex'))
  assert.equal(categoriaDoArquivo('AGENTS.md'), 'contrato')
  assert.equal(classifica([arquivo('AGENTS.md', 2)]).faixa, 'pesada')
})
test('E-218: informação insuficiente ou inválida aumenta a faixa e não pode ser rebaixada', () => {
  const ausente = classifica([arquivo('src/a.ts', 3)], { diff: null })
  assert.equal(ausente.faixa, 'pesada'); assert.equal(aplicarFaixa(ausente, 'leve').faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 3)], { diff: '' }).faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', -1)]).faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 0.5)]).faixa, 'pesada')
  const leve = classifica([arquivo('README.md', 1)])
  assert.equal(aplicarFaixa(leve, 'pesada').faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 1)], { esperados: 2 }).faixa, 'pesada')
})
test('E-218: contagem informa agentes sem presumir modelo externo', () => {
  assert.deepEqual(contarAgentes([{ lentes: [{}, {}], conjunto: true }, { lentes: [{}] }]), { total: 4, lentes: 3, conjuntos: 1, modelo: 'padrao-cli-codex' })
})
