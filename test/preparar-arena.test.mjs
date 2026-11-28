import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
const script = resolve('arena/codex/preparar.mjs')
test('prepara dois clones na mesma base e recusa sobrescrever', () => {
 const pai=mkdtempSync(join(tmpdir(),'arena-')), dir=join(pai,'rodada')
 execFileSync(process.execPath,[script,'simples',dir])
 const sha = cwd => execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim()
 const a=sha(join(dir,'hii-codex')), b=sha(join(dir,'codex-puro'))
 assert.equal(a,b); assert.equal(JSON.parse(readFileSync(join(dir,'manifesto.json'))).base,a)
 assert.equal(spawnSync(process.execPath,[script,'simples',dir]).status,2)
})
