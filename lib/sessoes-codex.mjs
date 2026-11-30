import { estimarEquivalenteApi, somarEquivalentesApi } from './custos.mjs'
import { isAbsolute, join, resolve } from 'node:path'
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readdirSync, realpathSync } from 'node:fs'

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

// Seleção explícita: exige identidade e checkout exatos, sem procurar sessões
// vizinhas. Um arquivo em escrita, substituído ou com link é inconclusivo.
export function medirSessaoCodexArquivo({ arquivo, sessao, checkout, checkoutEncerrado = false }) {
  if (typeof arquivo !== 'string' || !arquivo || typeof sessao !== 'string' || !sessao.trim() || typeof checkout !== 'string' || !checkout) throw new Error('arquivo, sessão e checkout são obrigatórios')
  const antes = lstatSync(arquivo)
  if (!antes.isFile() || antes.isSymbolicLink()) throw new Error('sessão deve ser arquivo regular sem link')
  if (antes.size > 128 * 1024 * 1024) throw new Error('arquivo de sessão excede limite de leitura')
  const fd = openSync(arquivo, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  let texto
  try {
    const aberto = fstatSync(fd)
    if (!aberto.isFile() || aberto.dev !== antes.dev || aberto.ino !== antes.ino || aberto.size !== antes.size || aberto.mtimeMs !== antes.mtimeMs) throw new Error('arquivo de sessão mudou antes da leitura')
    texto = readFileSync(fd, 'utf8')
    const depois = fstatSync(fd), caminho = lstatSync(arquivo)
    if (!caminho.isFile() || caminho.isSymbolicLink() || depois.dev !== aberto.dev || depois.ino !== aberto.ino || caminho.dev !== aberto.dev || caminho.ino !== aberto.ino || depois.size !== aberto.size || depois.mtimeMs !== aberto.mtimeMs || caminho.size !== aberto.size || caminho.mtimeMs !== aberto.mtimeMs) throw new Error('arquivo de sessão mudou durante leitura')
  } finally { closeSync(fd) }
  if (typeof checkoutEncerrado !== 'boolean') throw new Error('opção de checkout encerrado inválida')
  let raiz, encerrado = false
  try { raiz = realpathSync(checkout) }
  catch (e) {
    if (!checkoutEncerrado || e.code !== 'ENOENT' || !isAbsolute(checkout) || resolve(checkout) !== checkout) throw new Error('checkout esperado não pôde ser confirmado')
    try { lstatSync(checkout); throw new Error('checkout encerrado não deve ser link') } catch (ausente) { if (ausente.code !== 'ENOENT') throw ausente }
    raiz = checkout; encerrado = true
  }
  let quantidade = 0
  for (const linha of texto.split('\n')) {
    if (!linha.trim()) continue
    let evento
    try { evento = JSON.parse(linha) } catch { throw new Error('sessão contém JSON inválido') }
    if (evento?.type !== 'session_meta') continue
    const p = evento.payload
    if (!p || p.id !== sessao || typeof p.cwd !== 'string' || !p.cwd) throw new Error('identidade ou checkout da sessão não corresponde')
    let cwd
    if (encerrado) cwd = p.cwd
    else { try { cwd = realpathSync(p.cwd) } catch { throw new Error('checkout da sessão não pôde ser confirmado') } }
    if (cwd !== raiz) throw new Error('checkout da sessão não corresponde')
    quantidade++
  }
  if (quantidade !== 1) throw new Error('identidade da sessão ausente ou repetida')
  return { ...medirRegistrosCodex(texto), verificacaoCheckout: encerrado ? 'caminho-registrado' : 'caminho-real' }
}

// Descobre apenas pelo identificador exato no nome, depois confirma o arquivo
// e os metadados. Sem candidato único, não escolhe por data ou proximidade.
export function medirSessaoDescoberta({ diretorio, sessao, checkout, checkoutEncerrado = false, limiteEntradas = 100000 }) {
  if (typeof diretorio !== 'string' || !diretorio || typeof sessao !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(sessao) || !Number.isSafeInteger(limiteEntradas) || limiteEntradas < 1 || limiteEntradas > 1000000) throw new Error('diretório, identificador ou limite inválido')
  const raiz = lstatSync(diretorio)
  if (!raiz.isDirectory() || raiz.isSymbolicLink()) throw new Error('diretório de sessões inválido ou link')
  const pendentes = [diretorio], candidatos = []
  let entradas = 0
  while (pendentes.length) {
    const dir = pendentes.pop()
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      if (++entradas > limiteEntradas) throw new Error('limite de busca de sessões excedido')
      const caminho = join(dir, entrada.name)
      if (entrada.isSymbolicLink()) throw new Error('busca de sessão encontrou link simbólico')
      if (entrada.isDirectory()) pendentes.push(caminho)
      else if (entrada.isFile() && entrada.name.startsWith('rollout-') && entrada.name.endsWith('.jsonl')) {
        const ids = entrada.name.match(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/g) ?? []
        if (ids.includes(sessao)) candidatos.push(caminho)
      }
    }
  }
  if (candidatos.length !== 1) throw new Error(candidatos.length ? 'mais de um arquivo candidato para a sessão' : 'arquivo da sessão não encontrado')
  return medirSessaoCodexArquivo({ arquivo: candidatos[0], sessao, checkout, checkoutEncerrado })
}
