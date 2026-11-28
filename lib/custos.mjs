// Preços explícitos por milhão de tokens. Ausência ou inconsistência não é zero.
export function calcularCusto(usage, preco) {
  const valido = n => Number.isSafeInteger(n) && n >= 0
  const taxa = n => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!usage || !preco || (usage.cache_write_input_tokens !== undefined && usage.cache_write_input_tokens !== 0) || !valido(usage.input_tokens) || !valido(usage.cached_input_tokens) || !valido(usage.output_tokens) || usage.cached_input_tokens > usage.input_tokens || !taxa(preco.entrada) || !taxa(preco.cache) || !taxa(preco.saida)) return null
  return ((usage.input_tokens - usage.cached_input_tokens) * preco.entrada + usage.cached_input_tokens * preco.cache + usage.output_tokens * preco.saida) / 1_000_000
}
export function somarCustos(custos) {
  if (!Array.isArray(custos) || custos.some(c => typeof c !== 'number' || !Number.isFinite(c) || c < 0)) return null
  return custos.reduce((a, b) => a + b, 0)
}
