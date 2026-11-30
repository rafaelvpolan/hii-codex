#!/usr/bin/env node
// Inspeção sintática: não demonstra equivalência funcional.
import { parse } from '@babel/parser'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
const raiz = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
if (args.length !== 4 || args[0] !== '--origem' || args[2] !== '--saida') throw new Error('uso: --origem <checkout> --saida <arquivo>')
const origem = resolve(args[1]), saida = resolve(args[3])
const git = (...a) => execFileSync('git', ['-C', origem, ...a], { encoding: 'utf8' })
if (git('rev-parse', 'HEAD').trim() !== PIN) throw new Error('origem fora do commit fixado')
if (spawnSync('git', ['-C', origem, 'diff', '--quiet', 'HEAD', '--', 'hii/lib']).status !== 0) throw new Error('módulos de origem alterados')
const arquivos = git('ls-files', '-z', '--', 'hii/lib').split('\0').filter(x => x.endsWith('.mjs')).sort()
const ignorar = new Set(['start','end','loc','extra','leadingComments','trailingComments','innerComments','comments','errors'])
const normalizar = x => JSON.stringify(x, (k,v) => ignorar.has(k) ? undefined : v)
function exportacoes(texto) {
 const corpo = parse(texto, { sourceType: 'unambiguous' }).program.body
 const resultado = new Map()
 const guardar = (nome, item) => { if (resultado.has(nome)) throw new Error(`export duplicado: ${nome}`); resultado.set(nome, normalizar(item)) }
 const nomes = no => {
  if (!no) return []
  if (no.type === 'Identifier') return [no.name]
  if (no.type === 'RestElement') return nomes(no.argument)
  if (no.type === 'AssignmentPattern') return nomes(no.left)
  if (no.type === 'ArrayPattern') return no.elements.flatMap(nomes)
  if (no.type === 'ObjectPattern') return no.properties.flatMap(x => nomes(x.type === 'RestElement' ? x.argument : x.value))
  throw new Error(`padrão de export não suportado: ${no.type}`)
 }
 for (const no of corpo) {
  if (no.type === 'ExportAllDeclaration') { guardar(`* de ${no.source.value}`, no); continue }
  if (no.type === 'ExportDefaultDeclaration') { guardar('default', no.declaration); continue }
  if (no.type !== 'ExportNamedDeclaration') continue
  const d = no.declaration
  if (d?.type === 'VariableDeclaration') for (const item of d.declarations) for (const nome of nomes(item.id)) guardar(nome, { kind: d.kind, declaracao: item })
  else if (d?.id?.name) guardar(d.id.name, d)
  else if (d) throw new Error(`declaração não suportada: ${d.type}`)
  for (const item of no.specifiers ?? []) guardar(item.exported.name ?? item.exported.value, { especificador: item, fonte: no.source?.value ?? null })
 }
 return resultado
}
const fmt = xs => xs.length ? xs.map(x => `\`${x}\``).join(', ') : '—'
const linhas = ['# Comparação sintática de exports', '', `Origem: commit \`${PIN}\`. Gerado por \`node tools/auditar-exports.mjs --origem <checkout> --saida docs/auditoria-exports.md\`.`, '',
 'Compara declarações exportadas pela árvore sintática, sem comentários, posições ou representação literal. Igualdade da declaração não verifica funções privadas, imports, configuração, dados, efeitos ou execução. Reexports por lista são comparados como declarações, não resolvidos. Símbolo ausente não significa que sua função deva ser copiada sem adaptar o provedor.', '',
 '| Módulo de origem | Exports com declaração igual | Exports diferentes | Exports ausentes | Exports adicionais no destino |', '| --- | --- | --- | --- | --- |']
const digest = createHash('sha256')
let iguais = 0, diferentes = 0, ausentes = 0, adicionais = 0, ausentesEmModulos = 0, ausentesEmPresentes = 0
for (const arquivo of arquivos) {
 const nome = basename(arquivo), fonte = exportacoes(readFileSync(join(origem, arquivo),'utf8'))
 const caminho = join(raiz, 'motor-core', 'lib', nome)
 const conteudo = existsSync(caminho) ? readFileSync(caminho,'utf8') : null
 digest.update(nome + '\0' + (conteudo ?? '[ausente]') + '\0')
 const alvo = conteudo === null ? new Map() : exportacoes(conteudo)
 const eq = [], dif = [], falta = [], novo = []
 for (const [n, declaracao] of fonte) {
  if (!alvo.has(n)) falta.push(n)
  else if (alvo.get(n) === declaracao) eq.push(n)
  else dif.push(n)
 }
 for (const n of alvo.keys()) if (!fonte.has(n)) novo.push(n)
 for (const xs of [eq,dif,falta,novo]) xs.sort()
 iguais += eq.length; diferentes += dif.length; ausentes += falta.length; adicionais += novo.length
 if (conteudo === null) ausentesEmModulos += falta.length; else ausentesEmPresentes += falta.length
 linhas.push(`| \`${nome}\` | ${fmt(eq)} | ${fmt(dif)} | ${fmt(falta)} | ${fmt(novo)} |`)
}
linhas.push('', `Total: ${iguais} declarações iguais, ${diferentes} diferentes, ${ausentes} exports ausentes (${ausentesEmModulos} em módulos ausentes e ${ausentesEmPresentes} em módulos presentes) e ${adicionais} adicionais. Impressão dos módulos do destino: \`${digest.digest('hex')}\`.`, '')
writeFileSync(saida, linhas.join('\n'))
console.log(`Exports: ${iguais} iguais; ${diferentes} diferentes; ${ausentes} ausentes; ${adicionais} adicionais`)
