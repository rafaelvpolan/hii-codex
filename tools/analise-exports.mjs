import { parse } from '@babel/parser'

const ignorar = new Set(['start','end','loc','extra','leadingComments','trailingComments','innerComments','comments','errors'])
const normalizar = x => JSON.stringify(x, (k,v) => ignorar.has(k) ? undefined : v)
export function exportacoes(texto) {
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
