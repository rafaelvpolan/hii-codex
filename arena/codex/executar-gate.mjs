import { cpSync, copyFileSync, mkdtempSync, readFileSync, rmSync, lstatSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fingerprint } from './fingerprint.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const [rodadaArg, competidor] = process.argv.slice(2)
if (!rodadaArg || !['hii-codex', 'codex-puro'].includes(competidor) || process.platform !== 'linux') {
  console.error('Uso: node executar-gate.mjs <rodada> hii-codex|codex-puro (Linux + bubblewrap)')
  process.exit(2)
}
const rodada = resolve(rodadaArg), manifesto = JSON.parse(readFileSync(join(rodada, 'manifesto.json'), 'utf8'))
if (!['simples', 'media', 'complexa'].includes(manifesto.caso)) throw new Error('caso inválido')
const workspace = join(rodada, competidor), gate = join(aqui, 'casos', manifesto.caso, 'gate.test.mjs')
if (!lstatSync(workspace).isDirectory()) throw new Error('workspace inválido')
const diretorio = mkdtempSync(join(tmpdir(), 'hii-arena-gate-'))
try {
  const copia = join(diretorio, 'workspace')
  const arvoreAntes = fingerprint(workspace)
  cpSync(workspace, copia, { recursive: true, dereference: false, verbatimSymlinks: true, filter: caminho => basename(caminho) !== '.git' })
  if (fingerprint(copia) !== arvoreAntes || fingerprint(workspace) !== arvoreAntes) throw new Error('arvore mudou durante a copia')
  // A entrega não pode substituir o gate por um link simbólico que aponte ao host.
  const arquivoGate = join(copia, 'gate.test.mjs')
  rmSync(arquivoGate, { recursive: true, force: true })
  copyFileSync(gate, arquivoGate)
  const hash = createHash('sha256').update('node --test --test-reporter=tap gate.test.mjs\n').update(readFileSync(gate)).digest('hex')
  const args = ['--unshare-net', '--unshare-pid', '--die-with-parent', '--new-session',
    '--ro-bind', '/usr', '/usr', '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64',
    '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp', '--ro-bind', process.execPath, '/node',
    '--ro-bind', copia, '/workspace', '--chdir', '/workspace', '/usr/bin/sh', '-c',
    'printf ready >&3; exec 3>&-; exec /node --test --test-reporter=tap gate.test.mjs']
  const r = spawnSync('bwrap', args, { encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024,
    env: { PATH: '/usr/bin:/bin', HOME: '/tmp', LANG: 'C.UTF-8' }, stdio: ['ignore', 'pipe', 'pipe', 'pipe'] })
  const executado = !r.error && r.status !== null && r.output?.[3] === 'ready'
  const relatorio = r.stdout ?? ''
  const contagem = nome => { const m = [...relatorio.matchAll(new RegExp(`^# ${nome} (\\d+)$`, 'gm'))]; return m.length ? Number(m.at(-1)[1]) : null }
  const esperados = { simples: 2, media: 2, complexa: 3 }[manifesto.caso]
  const completos = contagem('tests') === esperados && contagem('pass') === esperados && contagem('fail') === 0 && contagem('skipped') === 0 && contagem('cancelled') === 0
  const arvoreEstavel = fingerprint(workspace) === arvoreAntes
  const resultado = { executado, passou: executado && r.status === 0 && completos && arvoreEstavel, testesCompletos: completos, arvoreEstavel, fingerprint: arvoreAntes, comandoHash: hash, codigo: r.status,
    erro: r.error?.message ?? null, saida: r.stdout ?? '', diagnostico: r.stderr ?? '' }
  console.log(JSON.stringify(resultado, null, 2))
  if (!resultado.passou) process.exitCode = executado ? 1 : 2
} finally { rmSync(diretorio, { recursive: true, force: true }) }
