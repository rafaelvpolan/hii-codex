import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { membrosDoProdutor, declaradosForaDosProdutores, gatilhoDeContrato } from '../motor-core/lib/contratos.mjs'

function repositorio(t, arquivos) {
  const raiz = mkdtempSync(join(tmpdir(), 'hii-e261-'))
  t.after(() => rmSync(raiz, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', ['-c', 'user.email=teste@example.invalid', '-c', 'user.name=Teste', ...args], { cwd: raiz, encoding: 'utf8' })
  const escrever = (path, conteudo) => { mkdirSync(dirname(join(raiz, path)), { recursive: true }); writeFileSync(join(raiz, path), conteudo) }
  git('init', '-q')
  for (const [path, conteudo] of Object.entries(arquivos)) escrever(path, conteudo)
  git('add', '.'); git('commit', '-qm', 'base')
  return { raiz, git, escrever }
}

test('E-261: membro somente lido não vira saída; membro escrito e DTO de resposta preservam alerta', t => {
  const entidade = 'core/src/user.entity.ts'
  const previstos = ['core/src/relatorio/']
  const { raiz, git, escrever } = repositorio(t, {
    'core/package.json': '{}', 'auth/package.json': '{}',
    [entidade]: 'export interface IUserIdentity {\n  branchDataAccess: number;\n}\n',
    'auth/src/flags.ts': 'export const flags = {\n  branchDataAccess: true,\n}\n',
    'auth/src/uso.ts': 'export const x = flags.branchDataAccess\n',
  })
  const textos = ['O DTO de query le branchDataAccess para selecionar o escopo.']
  assert.deepEqual(membrosDoProdutor(raiz, ['branchDataAccess'], ['core']), [{ id: 'branchDataAccess', arquivo: entidade }])
  const lido = gatilhoDeContrato({ raiz, textos, previstos })
  assert.deepEqual(lido.consumidores, []); assert.equal(lido.ativo, false)
  const escrito = gatilhoDeContrato({ raiz, textos, previstos: [...previstos, entidade] })
  assert.ok(escrito.consumidores.length > 0)
  escrever('core/src/relatorio/scope.ts', 'export interface Scope {\n  branchDataAccess: number;\n}\n')
  git('add', '.')
  assert.equal(declaradosForaDosProdutores(raiz, ['branchDataAccess'], ['core'], previstos).has('branchDataAccess'), false)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO da resposta vai ao app'], previstos }).ativo, true)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO de query e usado internamente'], previstos }).ativo, false)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO de saída vai ao app'], previstos: [entidade] }).ativo, true)
  const literal = repositorio(t, { 'core/package.json': '{}', 'core/src/x.ts': 'export const x = {\n  branchDataAccess: 1,\n}\n' })
  assert.deepEqual(membrosDoProdutor(literal.raiz, ['branchDataAccess'], ['core']), [])
})
