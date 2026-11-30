import { estimarEquivalenteApi } from '../../lib/custos.mjs'

const mediana = xs => {
  const ordenados = [...xs].sort((a, b) => a - b)
  const m = Math.floor(ordenados.length / 2)
  return ordenados.length % 2 ? ordenados[m] : (ordenados[m - 1] + ordenados[m]) / 2
}
const nanos = s => {
  const [inteiro, frac = ''] = s.split('.')
  return BigInt(inteiro) * 1000000000n + BigInt(frac.padEnd(9, '0'))
}
const formato = n => {
  const inteiro = n / 1000000000n
  const frac = String(n % 1000000000n).padStart(9, '0').replace(/0+$/, '')
  return frac ? `${inteiro}.${frac}` : String(inteiro)
}
const medianaDecimal = valores => {
  const ordenados = valores.map(nanos).sort((a,b) => a < b ? -1 : a > b ? 1 : 0)
  const m = Math.floor(ordenados.length / 2)
  return ordenados.length % 2 ? ordenados[m] : (ordenados[m - 1] + ordenados[m]) / 2n
}

// A previsão é baseada em despachos identificados; não mede a sessão condutora,
// latência de verificações, paralelismo, cobrança da assinatura nem próximas chamadas.
export function estimarRodadaCodex({ microtasks, historico, excluirId } = {}) {
  if (!Array.isArray(microtasks) || !Array.isArray(historico)) throw new TypeError('microtasks e historico devem ser listas')
  const registros = historico.filter(e => e && (!excluirId || e.id !== excluirId))
    .flatMap(e => Array.isArray(e.agentes) ? e.agentes : [])
  const frequencia = new Map()
  for (const a of registros) if (typeof a?.sessionId === 'string' && a.sessionId.trim()) {
    const id = a.sessionId.trim()
    frequencia.set(id, (frequencia.get(id) ?? 0) + 1)
  }
  const unicos = registros.filter(a => a?.ok === true && typeof a.sessionId === 'string' && a.sessionId.trim() &&
    frequencia.get(a.sessionId.trim()) === 1 && typeof a.especialista === 'string' && !!a.especialista &&
    typeof a.modeloSolicitado === 'string' && !!a.modeloSolicitado && typeof a.effortSolicitado === 'string' &&
    !!a.effortSolicitado && Number.isSafeInteger(a.ms) && a.ms > 0)
  const porMicrotask = microtasks.map(m => {
    const identificada = typeof m?.id === 'string' && !!m.id && typeof m.agente === 'string' && !!m.agente &&
      typeof m.modelo === 'string' && !!m.modelo && typeof m.effort === 'string' && !!m.effort
    const amostras = identificada ? unicos.filter(a => a.especialista.toLowerCase() === m.agente.toLowerCase() &&
      a.modeloSolicitado === m.modelo && a.effortSolicitado === m.effort) : []
    const custos = amostras.map(a => estimarEquivalenteApi(a.usage, a.modeloSolicitado))
    const disponivel = custos.length > 0 && custos.every(Boolean)
    return {
      id: m?.id ?? null, agente: m?.agente ?? null, modelo: m?.modelo ?? null, effort: m?.effort ?? null,
      amostras: amostras.length, ms: amostras.length ? mediana(amostras.map(a => a.ms)) : null,
      equivalenteApiUsd: disponivel ? formato(medianaDecimal(custos.map(c => c.valorUsd))) : null,
    }
  })
  const semHistorico = porMicrotask.filter(x => !x.amostras).map(x => x.id)
  const semEquivalente = porMicrotask.filter(x => x.equivalenteApiUsd === null).map(x => x.id)
  const somaMs = porMicrotask.length && !semHistorico.length ? porMicrotask.reduce((n, x) => n + x.ms, 0) : null
  const ms = somaMs !== null && Number.isFinite(somaMs) && somaMs <= Number.MAX_SAFE_INTEGER ? somaMs : null
  const equivalenteApiUsd = porMicrotask.length && !semEquivalente.length ? formato(porMicrotask.reduce((n,x) => n + nanos(x.equivalenteApiUsd), 0n)) : null
  return { porMicrotask, semHistorico, semEquivalente,
    total: { ms, equivalenteApiUsd, custoFaturadoUsd: null, completo: false,
      motivo: 'estimativa apenas de despachos sequenciais; condutor, pré-checagem e gate não modelados; equivalente API não é cobrança' } }
}
