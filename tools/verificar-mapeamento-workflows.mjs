import { exportacoes } from './analise-exports.mjs'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
if (args.length !== 4 || args[0] !== '--origem' || args[2] !== '--saida') throw new Error('uso: --origem <checkout> --saida <arquivo>')
const raiz = fileURLToPath(new URL('..', import.meta.url)), origem = resolve(args[1])
const pin = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
if (execFileSync('git', ['-C', origem, 'rev-parse', 'HEAD'], {encoding:'utf8'}).trim() !== pin) throw new Error('origem fora do commit fixado')
execFileSync('git', ['-C', origem, 'diff', '--quiet', 'HEAD', '--', 'hii/lib/workflow-despacho.mjs', 'hii/lib/workflow-zambot.mjs'])
const documento = readFileSync(join(raiz, 'docs/auditoria-workflow-interfaces.md'), 'utf8')
const linhas = [...documento.matchAll(/^\| \[`(workflow-(?:despacho|zambot)\.mjs):([^`]+)`\]\(([^)]+)\) \| ([^|]+) \| ([^|]+) \|$/gm)]
const mapa = new Map()
for (const [, modulo, nome, url, classificacao, evidencia] of linhas) {
 const chave = `${modulo}:${nome}`
 if (mapa.has(chave) || !classificacao.trim() || !evidencia.trim()) throw new Error(`classificação duplicada ou vazia: ${chave}`)
 const fonte = readFileSync(join(origem, 'hii/lib', modulo), 'utf8').split('\n')
 const match = url.match(/#L(\d+)$/), linha = match && fonte[Number(match[1]) - 1]
 if (!url.startsWith(`https://github.com/rafaelvpolan/hii-claude/blob/${pin}/hii/lib/${modulo}#L`) || !linha || !new RegExp(`^export (?:async )?(?:function|const) ${nome}\\b`).test(linha)) throw new Error(`referência inválida: ${chave}`)
 mapa.set(chave, true)
}
const esperados = []
for (const modulo of ['workflow-despacho.mjs', 'workflow-zambot.mjs']) {
 const fonte = exportacoes(readFileSync(join(origem, 'hii/lib', modulo),'utf8'))
 const caminho = join(raiz, 'motor-core/lib', modulo)
 const destino = existsSync(caminho) ? exportacoes(readFileSync(caminho,'utf8')) : new Map()
 for (const nome of fonte.keys()) if (!destino.has(nome)) esperados.push(`${modulo}:${nome}`)
}
const faltam = esperados.filter(x => !mapa.has(x)), extras = [...mapa.keys()].filter(x => !esperados.includes(x))
if (faltam.length || extras.length) throw new Error(`mapeamento de workflows divergente: faltam=${faltam}; extras=${extras}`)
writeFileSync(resolve(args[3]), `Interfaces de workflows ausentes classificadas e referenciadas: ${esperados.length}.\n`)
console.log(`Interfaces de workflows classificadas: ${esperados.length}`)
