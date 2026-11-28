import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Comparar apenas pares independentes com as mesmas condições registradas.
export function comparar(a, b) {
  const problemas = []
  for (const campo of ['caso', 'base', 'pedidoHash', 'modelo', 'configHash']) {
    if (!a?.[campo] || !b?.[campo] || a[campo] !== b[campo]) problemas.push(`condição incompatível: ${campo}`)
  }
  if (a?.competidor !== 'hii-codex' || b?.competidor !== 'codex-puro') problemas.push('competidores inválidos')
  if (a?.isolamento !== 'validado' || b?.isolamento !== 'validado') problemas.push('isolamento não validado')
  if (a?.gate?.executado !== true || b?.gate?.executado !== true || a.gate.comandoHash !== b.gate.comandoHash || !a.gate.comandoHash) problemas.push('gate neutro ausente ou diferente')
  if (a?.juiz?.cego !== true || b?.juiz?.cego !== true) problemas.push('avaliação cega ausente')
  for (const r of [a, b]) {
    if (!Number.isFinite(r?.tempoMs) || r.tempoMs <= 0 || !Number.isFinite(r?.juiz?.inteligencia) || !Number.isFinite(r?.juiz?.qualidade)) problemas.push('métricas ausentes')
    if (typeof r?.gate?.passou !== 'boolean') problemas.push('resultado do gate ausente')
    if (r?.custoUsd != null && (!Number.isFinite(r.custoUsd) || r.custoUsd < 0)) problemas.push('custo inválido')
  }
  if (problemas.length) return { valido: false, problemas }
  return { valido: true, caso: a.caso, gate: { hii: a.gate.passou, puro: b.gate.passou },
    tempoMs: { hii: a.tempoMs, puro: b.tempoMs }, custoUsd: { hii: a.custoUsd ?? null, puro: b.custoUsd ?? null },
    inteligencia: { hii: a.juiz.inteligencia, puro: b.juiz.inteligencia }, qualidade: { hii: a.juiz.qualidade, puro: b.juiz.qualidade } }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4) throw new Error('uso: node comparar.mjs hii.json puro.json')
    const r = comparar(...process.argv.slice(2).map(f => JSON.parse(readFileSync(f, 'utf8'))))
    console.log(JSON.stringify(r, null, 2)); if (!r.valido) process.exitCode = 1
  } catch (e) { console.error(e.message); process.exitCode = 2 }
}
