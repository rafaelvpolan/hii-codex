import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { definirChave, lerChave, assinarAval, assinaturaConfere, mensagemDoAval } from '../motor-core/lib/chave-humana.mjs'

test('assinatura vincula a aprovação à execução e à árvore', async () => {
 const casa = mkdtempSync(join(tmpdir(), 'hii-aval-'))
 const env = { XDG_CONFIG_HOME: casa }
 const frase = 'frase longa apenas para teste'
 const respostas = (...itens) => async () => itens.shift()
 try {
  await definirChave({ env, tty: true, lerFrase: respostas(frase, frase), escrever: () => {} })
  const chave = lerChave(env)
  assert.equal(statSync(chave.arquivo).mode & 0o777, 0o600)
  assert.ok(!readFileSync(chave.arquivo, 'utf8').includes(frase))
  const assinatura = await assinarAval({ chave, execucao: 'execucao-1', fingerprint: 'arvore-1' }, { tty: true, lerFrase: respostas(frase) })
  assert.equal(assinaturaConfere(chave, assinatura, 'execucao-1', 'arvore-1'), true)
  assert.equal(assinaturaConfere(chave, assinatura, 'execucao-2', 'arvore-1'), false)
  assert.equal(assinaturaConfere(chave, assinatura, 'execucao-1', 'arvore-2'), false)
  assert.equal(assinaturaConfere(chave, assinatura, 'execucao-1\narvore-1', 'arvore-2'), false)
  await assert.rejects(assinarAval({ chave, execucao: 'e', fingerprint: 'f' }, { tty: false }), /terminal interativo/)
  assert.throws(() => mensagemDoAval('a\nb', 'c'), /invalido/)
 } finally { rmSync(casa, { recursive: true, force: true }) }
})
