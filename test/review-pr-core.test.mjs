import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { portoesDoPr, escopoDoPr } from '../motor-core/lib/review-pr.mjs'
import { resumirSaida, querResumo } from '../motor-core/lib/saida-curta.mjs'

test('portões recusam PR fechado, rascunho e mergeado', () => {
 const pr = { state: 'OPEN', isDraft: false, reviews: [] }
 assert.equal(portoesDoPr(pr).revisar, true)
 for (const mudanca of [{ state: 'CLOSED' }, { isDraft: true }, { mergedAt: '2026-01-01' }]) assert.equal(portoesDoPr({ ...pr, ...mudanca }).revisar, false)
})
test('arquivo de documentação em pasta de testes conta uma única vez', () => {
 const dir = mkdtempSync(join(tmpdir(), 'hii-pr-'))
 try {
  const resultado = escopoDoPr(dir, ['test/README.md', 'docs/guia.md', 'src/main.js'])
  assert.equal(resultado.teste, 1)
  assert.equal(resultado.doc, 1)
  assert.equal(resultado.producao, 1)
 } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('resumo preserva saída estruturada quando solicitado', () => {
 assert.equal(querResumo('revisar', ['--plano-json']), false)
 assert.equal(querResumo('revisar', ['--detalhe']), false)
 assert.equal(resumirSaida('revisar', 'resultado curto'), 'resultado curto')
})
