import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { escreverAtomico } from '../motor-core/lib/evidencias.mjs'

test('escrita usa arquivo temporário exclusivo e limpa em caso de falha', () => {
 const dir = mkdtempSync(join(tmpdir(), 'hii-atomico-'))
 try {
  const alvo = join(dir, 'estado.json'), externo = join(dir, 'externo')
  writeFileSync(externo, 'inalterado')
  symlinkSync(externo, `${alvo}.${process.pid}.tmp`)
  escreverAtomico(alvo, 'novo')
  assert.equal(readFileSync(alvo, 'utf8'), 'novo')
  assert.equal(readFileSync(externo, 'utf8'), 'inalterado')
  const bloqueado = join(dir, 'diretorio')
  mkdirSync(bloqueado)
  assert.throws(() => escreverAtomico(bloqueado, 'nao deve persistir'))
  assert.deepEqual(readdirSync(dir).filter(x => x.startsWith('diretorio.')), [])
 } finally { rmSync(dir, { recursive: true, force: true }) }
})
