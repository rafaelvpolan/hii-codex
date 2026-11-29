import { custoDaOrquestradora } from './medicao.mjs'

export const PAPEIS_DO_CUSTO = Object.freeze(['escrever', 'revisar', 'desenhar', 'conduzir'])
const valido = n => typeof n === 'number' && Number.isFinite(n) && n >= 0
const arredondar = n => valido(n) ? Number(n.toFixed(4)) : null

export function papelDoAgente(a, projetistas = new Set(['martins'])) {
  const m = String(a?.microtask ?? '')
  if (a?.conjunto || /^(?:revisao:|zambot-\d|lente-)/.test(m)) return 'revisar'
  if (projetistas.has(String(a?.especialista ?? '').toLowerCase()) || /^desenhar(?:-|$)/.test(m)) return 'desenhar'
  return 'escrever'
}

export function custoPorPapel(estado, opcoes = {}) {
  const papeis = ['escrever', 'revisar', 'desenhar']
  const saida = Object.fromEntries(papeis.map(p => [p, { usd: 0, despachos: 0, naoMedidos: 0 }]))
  for (const a of estado?.agentes ?? []) {
    const linha = saida[papelDoAgente(a, opcoes.projetistas)]
    linha.despachos++
    if (valido(a?.custoUsd)) linha.usd += a.custoUsd
    else linha.naoMedidos++
  }
  for (const p of papeis) saida[p].usd = saida[p].naoMedidos || !Number.isFinite(saida[p].usd) ? null : arredondar(saida[p].usd)
  const orq = opcoes.orquestradora
  saida.conduzir = orq?.medido === true && valido(orq.custoUsd)
    ? { usd: arredondar(orq.custoUsd), medido: true }
    : { usd: null, medido: false, motivo: String(orq?.motivo ?? 'nao medido') }
  const completos = papeis.every(p => saida[p].usd !== null)
  const agentes = completos ? arredondar(papeis.reduce((n, p) => n + saida[p].usd, 0)) : null
  saida.total = { agentesUsd: agentes, usd: agentes !== null && saida.conduzir.medido ? arredondar(agentes + saida.conduzir.usd) : null }
  return saida
}

export function linhaDoCustoPorPapel(c) {
  const papel = p => `${p} ${c[p].usd === null ? 'NAO medido' : `US$ ${c[p].usd.toFixed(2)}`} (${c[p].despachos} despacho(s)${c[p].naoMedidos ? `, ${c[p].naoMedidos} sem custo medido` : ''})`
  const conduzir = c.conduzir.medido ? `conduzir US$ ${c.conduzir.usd.toFixed(2)}` : `conduzir NAO medido (${c.conduzir.motivo})`
  const total = c.total.usd === null ? 'total NAO medido' : `total US$ ${c.total.usd.toFixed(2)}`
  return `custo por papel: ${papel('escrever')} · ${papel('revisar')} · ${papel('desenhar')} · ${conduzir} — ${total}`
}

export function medirCustoPorPapel(raiz, estado, elenco) {
  const orquestradora = custoDaOrquestradora({ raiz, desde: estado.criadaEm })
  const projetistas = new Set((elenco?.especialistas ?? []).filter(e => e.papel === 'projetista').map(e => String(e.id).toLowerCase()))
  return custoPorPapel(estado, { projetistas: projetistas.size ? projetistas : undefined, orquestradora })
}
