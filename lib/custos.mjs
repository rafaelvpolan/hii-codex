// Preços explícitos por milhão de tokens. Ausência ou inconsistência não é zero.
export function calcularCusto(usage, preco) {
  const valido = n => Number.isSafeInteger(n) && n >= 0
  const taxa = n => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!usage || !preco || usage.cache_write_input_tokens !== 0 || !valido(usage.input_tokens) || !valido(usage.cached_input_tokens) || !valido(usage.output_tokens) || usage.cached_input_tokens > usage.input_tokens || !taxa(preco.entrada) || !taxa(preco.cache) || !taxa(preco.saida)) return null
  const total = ((usage.input_tokens - usage.cached_input_tokens) * preco.entrada + usage.cached_input_tokens * preco.cache + usage.output_tokens * preco.saida) / 1_000_000
  return Number.isFinite(total) ? total : null
}
export function somarCustos(custos) {
  if (!Array.isArray(custos) || custos.some(c => typeof c !== 'number' || !Number.isFinite(c) || c < 0)) return null
  const total = custos.reduce((a, b) => a + b, 0)
  return Number.isFinite(total) ? total : null
}

// Tarifa pública da API padrão, observada em 2026-11-28. Valores em centavos
// por milhão de tokens. É equivalente de tabela, não faturamento do ChatGPT.
export const TARIFAS_API = Object.freeze({
  'gpt-6.1-sol': { entrada: 200, cache: 10, saida: 1000, fonte: 'https://developers.openai.com/api/docs/models/gpt-6.1-sol' },
  'gpt-6.2-sol': { entrada: 200, cache: 10, saida: 1000, fonte: 'https://developers.openai.com/api/docs/models/gpt-6.2-sol' },
})

export function estimarEquivalenteApi(usage, modelo) {
  const tarifa = typeof modelo === 'string' && Object.hasOwn(TARIFAS_API, modelo) ? TARIFAS_API[modelo] : null
  const valido = x => Number.isSafeInteger(x) && x >= 0
  if (!tarifa || !usage || !valido(usage.input_tokens) || !valido(usage.cached_input_tokens) || !valido(usage.output_tokens) || usage.cached_input_tokens > usage.input_tokens || usage.cache_write_input_tokens !== 0 || usage.input_tokens > 272000) return null
  const u = BigInt(usage.input_tokens), c = BigInt(usage.cached_input_tokens), o = BigInt(usage.output_tokens)
  const unidades = (u - c) * BigInt(tarifa.entrada) + c * BigInt(tarifa.cache) + o * BigInt(tarifa.saida)
  const divisor = 100000000n
  const inteiro = unidades / divisor, frac = String(unidades % divisor).padStart(8, '0').replace(/0+$/, '')
  return { valorUsd: frac ? `${inteiro}.${frac}` : `${inteiro}`, tipo: 'equivalente_api_padrao', modelo, fonte: tarifa.fonte, tarifaObservadaEm: '2026-11-28' }
}

// Soma apenas valores produzidos sob a mesma tabela; uma parcela desconhecida
// torna o total desconhecido. A escala decimal evita erro de ponto flutuante.
export function somarEquivalentesApi(valores) {
  if (!Array.isArray(valores) || valores.length === 0) return null
  const primeiro = valores[0]
  if (!primeiro || primeiro.tipo !== 'equivalente_api_padrao' || !primeiro.modelo || !primeiro.fonte || !primeiro.tarifaObservadaEm) return null
  let total = 0n
  for (const v of valores) {
    if (!v || v.tipo !== primeiro.tipo || v.modelo !== primeiro.modelo || v.fonte !== primeiro.fonte || v.tarifaObservadaEm !== primeiro.tarifaObservadaEm || typeof v.valorUsd !== 'string' || !/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(v.valorUsd)) return null
    const [inteiro, frac = ''] = v.valorUsd.split('.')
    total += BigInt(inteiro) * 100000000n + BigInt(frac.padEnd(8, '0') || '0')
  }
  const inteiro = total / 100000000n, frac = String(total % 100000000n).padStart(8, '0').replace(/0+$/, '')
  return { ...primeiro, valorUsd: frac ? `${inteiro}.${frac}` : `${inteiro}` }
}
// Consolida apenas os despachos fornecidos. Não inclui a sessão condutora e
// não representa cobrança da assinatura. Ausência ou duplicidade invalida o total.
export function resumirEquivalenteDeAgentes(agentes) {
  if (!Array.isArray(agentes)) throw new Error('lista de agentes inválida')
  const sessoes = new Set(), grupos = new Map(), problemas = []
  for (const [i, a] of agentes.entries()) {
    if (typeof a?.sessionId !== 'string' || !a.sessionId.trim()) { problemas.push(`sessão desconhecida no agente ${i + 1}`); continue }
    if (sessoes.has(a.sessionId)) { problemas.push(`sessão duplicada no agente ${i + 1}`); continue }
    sessoes.add(a.sessionId)
    const valor = estimarEquivalenteApi(a?.usage, a?.modeloSolicitado)
    if (!valor) { problemas.push(`uso ou tarifa desconhecidos no agente ${i + 1}`); continue }
    if (!grupos.has(valor.modelo)) grupos.set(valor.modelo, [])
    grupos.get(valor.modelo).push(valor)
  }
  const componentes = [...grupos.values()].map(somarEquivalentesApi)
  if (componentes.some(c => !c)) problemas.push('parcelas incompatíveis')
  let unidades = 0n
  for (const c of componentes.filter(Boolean)) {
    const [inteiro, frac = ''] = c.valorUsd.split('.')
    unidades += BigInt(inteiro) * 100000000n + BigInt(frac.padEnd(8, '0') || '0')
  }
  const inteiro=unidades / 100000000n, frac=String(unidades % 100000000n).padStart(8,'0').replace(/0+$/,'')
  return { agentes:agentes.length, completo:agentes.length > 0 && problemas.length === 0, valorUsd:agentes.length > 0 && problemas.length === 0 ? (frac ? `${inteiro}.${frac}` : `${inteiro}`) : null, tipo:'equivalente_api_padrao_despachos', componentes:componentes.filter(Boolean), problemas }
}
// Freio de equivalente apenas entre despachos. Não limita a chamada em andamento
// e não equivale ao valor faturado pela assinatura.
export function avaliarLimiteEquivalente(agentes, limiteUsd) {
  if (!Array.isArray(agentes)) throw new Error('lista de agentes inválida')
  if (typeof limiteUsd !== 'string' || !/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(limiteUsd)) throw new Error('limite equivalente inválido')
  const unidades = texto => { const [inteiro, frac=''] = texto.split('.'); return BigInt(inteiro)*100000000n + BigInt(frac.padEnd(8,'0') || '0') }
  const limite=unidades(limiteUsd)
  if (limite <= 0n) throw new Error('limite equivalente deve ser positivo')
  const resumo=agentes.length ? resumirEquivalenteDeAgentes(agentes) : null
  if (resumo && !resumo.completo) return { permitir:false, motivo:'equivalente dos despachos desconhecido', tipo:'freio_equivalente_entre_despachos', limiteRigido:false, limiteUsd, gastoEquivalenteUsd:null }
  const gasto=agentes.length ? resumo.valorUsd : '0'
  return { permitir:unidades(gasto)<limite, motivo:unidades(gasto)<limite ? '' : 'limite equivalente atingido', tipo:'freio_equivalente_entre_despachos', limiteRigido:false, limiteUsd, gastoEquivalenteUsd:gasto }
}
