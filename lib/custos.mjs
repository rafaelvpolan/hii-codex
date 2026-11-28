// Preços explícitos por milhão de tokens. Ausência ou inconsistência não é zero.
export function calcularCusto(usage, preco) {
  const valido = n => Number.isSafeInteger(n) && n >= 0
  const taxa = n => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!usage || !preco || usage.cache_write_input_tokens !== 0 || !valido(usage.input_tokens) || !valido(usage.cached_input_tokens) || !valido(usage.output_tokens) || usage.cached_input_tokens > usage.input_tokens || !taxa(preco.entrada) || !taxa(preco.cache) || !taxa(preco.saida)) return null
  return ((usage.input_tokens - usage.cached_input_tokens) * preco.entrada + usage.cached_input_tokens * preco.cache + usage.output_tokens * preco.saida) / 1_000_000
}
export function somarCustos(custos) {
  if (!Array.isArray(custos) || custos.some(c => typeof c !== 'number' || !Number.isFinite(c) || c < 0)) return null
  return custos.reduce((a, b) => a + b, 0)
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
