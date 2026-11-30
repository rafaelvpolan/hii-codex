#!/usr/bin/env node
// O estado e as credenciais do usuário não pertencem às execuções da suíte.
import { mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ambienteDaSuite } from './ambiente-testes.mjs'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('..', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'hii-suite-'))
try {
  for (const name of ['home', 'tmp', 'motor', 'codex']) mkdirSync(join(dir, name))
  const env = ambienteDaSuite(dir)
  const testes = readdirSync(join(root, 'test')).filter(n => n.endsWith('.test.mjs')).sort().map(n => join(root, 'test', n))
  if (!testes.length) throw new Error('nenhum teste encontrado')
  const resultado = spawnSync(process.execPath, ['--test', ...testes], { cwd: root, env, stdio: 'inherit' })
  if (resultado.error) throw resultado.error
  process.exitCode = resultado.status ?? 1
  if (process.exitCode === 0) {
    const python = spawnSync('python3', ['-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_*.py'],
      { cwd: root, env: { ...env, PYTHONDONTWRITEBYTECODE: '1' }, stdio: 'inherit' })
    if (python.error) throw python.error
    process.exitCode = python.status ?? 1
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
