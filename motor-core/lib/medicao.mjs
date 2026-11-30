import { estimarEquivalenteApi } from '../../lib/custos.mjs'

// O Codex CLI não informa cobrança da assinatura. O equivalente da API é
// calculado separadamente a partir dos tokens e do modelo efetivamente pedidos.
export function registroDoAgente(base, resultado) {
  const r = resultado ?? {}
  const uso = r.usage && typeof r.usage === 'object' ? { ...r.usage } : null
  const modelo = typeof r.modeloSolicitado === 'string' ? r.modeloSolicitado : null
  return {
    ...base,
    ok: r.ok === true,
    ms: Number.isFinite(r.ms) && r.ms >= 0 ? r.ms : 0,
    custoUsd: null,
    custoEquivalenteApi: estimarEquivalenteApi(uso, modelo),
    modeloSolicitado: modelo,
    effortSolicitado: typeof r.effortSolicitado === 'string' && r.effortSolicitado.trim() ? r.effortSolicitado : null,
    turnos: Number.isSafeInteger(r.turnos) && r.turnos >= 0 ? r.turnos : 0,
    ferramentas: Number.isSafeInteger(r.ferramentas) && r.ferramentas >= 0 ? r.ferramentas : 0,
    timeout: !!r.timeout,
    log: typeof r.log === 'string' ? r.log : '',
    sessionId: typeof r.sessionId === 'string' && r.sessionId.trim() ? r.sessionId : null,
    usage: uso,
    modelUsage: null,
    negacoes: Array.isArray(r.negacoes) ? r.negacoes : [],
    avisos: Array.isArray(r.avisos) ? [...r.avisos] : [],
    hooks: [],
    terminalReason: r.terminalReason ?? null,
    subagentes: null,
    rateLimit: r.rateLimit ?? null,
    resultados: Array.isArray(r.resultados) ? r.resultados : [],
    ...(r.motivo ? { motivo: String(r.motivo) } : {}),
    instante: new Date().toISOString(),
  }
}

export function somaMedida(agentes) {
  if (!Array.isArray(agentes) || agentes.length === 0 || agentes.some(a => typeof a?.custoUsd !== 'number' || !Number.isFinite(a.custoUsd) || a.custoUsd < 0)) return null
  const total = agentes.reduce((n, a) => n + a.custoUsd, 0)
  return Number.isFinite(total) ? total : null
}

// Runs de outro orquestrador não são interpretados como sessões Codex.
export function custoDoRunDoWorkflow(_raiz, runId) {
  if (typeof runId !== 'string' || !/^[\w.-]+$/.test(runId)) throw new Error('id de run inválido')
  return { encontrado: false, motivo: 'medição de run externo não suportada pelo adaptador Codex', agentes: [] }
}

export function custoDaOrquestradora() {
  return { medido: false, custoUsd: null, motivo: 'custo da sessão Codex condutora não medido' }
}

export function custoDoUso(modelo) {
  return { usd: null, modelo: String(modelo ?? '') }
}
