import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const [caso, destino] = process.argv.slice(2)
if (!['simples', 'media', 'complexa'].includes(caso) || !destino || existsSync(resolve(destino))) {
  console.error('Uso: node preparar.mjs simples|media|complexa <diretorio-inexistente>')
  process.exit(2)
}
const dir = resolve(destino), fonte = join(root, 'casos', caso), base = join(dir, 'base')
mkdirSync(dir); cpSync(join(fonte, 'workspace'), base, { recursive: true })
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
git(base, 'init', '-q', '-b', 'main')
git(base, '-c', 'user.name=arena', '-c', 'user.email=arena@example.invalid', 'add', '.')
git(base, '-c', 'user.name=arena', '-c', 'user.email=arena@example.invalid', 'commit', '-q', '-m', 'base')
for (const nome of ['hii-codex', 'codex-puro']) {
  git(dir, 'clone', '-q', '--no-hardlinks', base, join(dir, nome))
  git(join(dir, nome), 'remote', 'remove', 'origin')
}
const sha = git(base, 'rev-parse', 'HEAD'), pedido = readFileSync(join(fonte, 'pedido.md'))
writeFileSync(join(dir, 'pedido.md'), pedido)
writeFileSync(join(dir, 'manifesto.json'), JSON.stringify({ caso, base: sha, pedidoHash: createHash('sha256').update(pedido).digest('hex'), gate: join(fonte, 'gate.test.mjs'), status: 'preparado; isolamento e execução não validados' }, null, 2) + '\n')
console.log(`Preparado em ${dir}; não há isolamento configurado para execução.`)
