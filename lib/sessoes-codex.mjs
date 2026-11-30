import { estimarEquivalenteApi, somarEquivalentesApi } from './custos.mjs'

// Lê somente registros estruturados; nunca usa o conteúdo das mensagens.
// Um registro sem contexto, repetido com conteúdo diferente ou incompleto
// impede declarar um total. O chamador deve selecionar a sessão correta.
export function medirRegistrosCodex(jsonl) {
  const contextos = new Map(), respostas = new Map(), erros = []
  let sessao = null
  for (const [indice, linha] of String(jsonl ?? '').split('\n').entries()) {
    if (!linha.trim()) continue
    let ev
    try { ev = JSON.parse(linha) } catch { erros.push(`linha ${indice + 1} inválida`); continue }
    const p = ev?.payload
    if (!p || typeof p !== 'object') continue
    if (ev.type === 'session_meta' && typeof p.id === 'string') {
      if (sessao && sessao !== p.id) erros.push('mais de uma sessão no arquivo')
      sessao = p.id
    }
    if (ev.type === 'turn_context' && typeof p.root_turn_id === 'string' && typeof p.model === 'string') {
      const anterior = contextos.get(p.root_turn_id)
      if (anterior && anterior !== p.model) erros.push('modelo divergente para o turno')
      contextos.set(p.root_turn_id, p.model)
    }
    if (ev.type !== 'token_usage_record') continue
    if (!sessao) { erros.push('registro anterior à identidade da sessão'); continue }
    if (typeof p.session_id !== 'string' || p.session_id !== sessao) { erros.push('registro pertence a outra sessão'); continue }
    if (typeof p.response_id !== 'string' || !p.response_id || typeof p.root_turn_id !== 'string') { erros.push('registro sem identificador'); continue }
    const modelo = contextos.get(p.root_turn_id)
    if (!modelo) { erros.push('registro sem contexto de modelo anterior'); continue }
    const uso = p.usage
    if (!uso || typeof uso !== 'object') { erros.push('registro sem uso'); continue }
    const campos = ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens']
    if (campos.some(k => !Number.isSafeInteger(uso[k]) || uso[k] < 0) || uso.cached_input_tokens > uso.input_tokens) { erros.push('registro de uso incompleto ou inválido'); continue }
    const registro = { modelo, usage: Object.fromEntries(campos.map(k => [k,uso[k]])) }
    const anterior = respostas.get(p.response_id)
    if (anterior && JSON.stringify(anterior) !== JSON.stringify(registro)) erros.push('identificador de resposta com uso divergente')
    else respostas.set(p.response_id, registro)
  }
  const registros = [...respostas.values()]
  if (!sessao) erros.push('identidade da sessão ausente')
  if (!registros.length) erros.push('nenhum registro de uso')
  // O uso pode ser completo mesmo quando não há tarifa conhecida. Somar em
  // inteiro evita perda de precisão quando a sessão tem muitas respostas.
  const grupos = new Map()
  if (!erros.length) for (const r of registros) {
    if (!grupos.has(r.modelo)) grupos.set(r.modelo, { respostas: 0, input_tokens: 0n, cached_input_tokens: 0n, cache_write_input_tokens: 0n, output_tokens: 0n })
    const g = grupos.get(r.modelo); g.respostas++
    for (const campo of ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens']) g[campo] += BigInt(r.usage[campo])
  }
  const usoPorModelo = erros.length ? null : [...grupos.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([modelo, g]) => ({ modelo, respostas:g.respostas, ...Object.fromEntries(Object.entries(g).filter(([k]) => k !== 'respostas').map(([k,v]) => [k,String(v)])) }))
  const equivalentes = registros.map(r => estimarEquivalenteApi(r.usage, r.modelo))
  if (equivalentes.some(v => v === null)) erros.push('tarifa ou dados insuficientes para equivalente')
  const total = erros.length ? null : somarEquivalentesApi(equivalentes)
  if (!erros.length && !total) erros.push('modelos ou tabelas diferentes impedem o total agregado')
  return { sessao, respostas: registros.length, registrosValidos: erros.length === 0, usoPorModelo, custoEquivalenteApi: total, erros }
}
