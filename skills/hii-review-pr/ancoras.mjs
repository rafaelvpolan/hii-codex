// Mapeia linhas do lado novo em hunks completos. Formatos ambíguos não são prova.
export function linhasDoDiff(patch) {
  if (typeof patch !== 'string') throw new TypeError('diff deve ser texto')
  const arquivos = new Map(), erros = []
  let arquivo = null, cabecalho = false, hunk = null
  const concluir = () => {
    if (hunk && (hunk.antigas !== 0 || hunk.novas !== 0)) erros.push('hunk incompleto ou contagem divergente')
    hunk = null
  }
  for (const linha of patch.split('\n')) {
    if (linha.startsWith('diff --git ')) {
      concluir(); arquivo = null; cabecalho = true; continue
    }
    if (hunk && (hunk.antigas > 0 || hunk.novas > 0)) {
      if (linha.startsWith('\\ No newline at end of file')) continue
      const tipo = linha[0]
      if (tipo === ' ') { arquivos.get(arquivo).set(hunk.linha, linha.slice(1)); hunk.antigas--; hunk.novas--; hunk.linha++ }
      else if (tipo === '-') hunk.antigas--
      else if (tipo === '+') { arquivos.get(arquivo).set(hunk.linha, linha.slice(1)); hunk.novas--; hunk.linha++ }
      else { erros.push('linha inválida dentro do hunk'); hunk = null; continue }
      if (hunk.antigas < 0 || hunk.novas < 0) { erros.push('contagem do hunk excedida'); hunk = null }
      continue
    }
    if (hunk && linha.startsWith('\\ No newline at end of file')) continue
    if (hunk && /^[ +\-]/.test(linha)) { erros.push('contagem do hunk excedida'); hunk = null; continue }
    if (linha.startsWith('+++ ')) {
      if (!cabecalho) { erros.push('arquivo sem cabeçalho git'); continue }
      const nome = linha.slice(4)
      if (nome === '/dev/null') { arquivo = null; continue }
      if (!nome.startsWith('b/') || nome.includes('\t') || nome.includes('\r')) { erros.push('caminho do diff não interpretável'); arquivo = null; continue }
      arquivo = nome.slice(2)
      if (!arquivo || arquivo.startsWith('/') || arquivo.split('/').some(x => x === '..' || x === '.')) { erros.push('caminho inválido no diff'); arquivo = null; continue }
      if (!arquivos.has(arquivo)) arquivos.set(arquivo, new Map())
      continue
    }
    if (linha.startsWith('@@')) {
      concluir()
      const m = linha.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/)
      if (!m || !arquivo) { erros.push('cabeçalho de hunk inválido'); continue }
      hunk = { antigas: Number(m[2] ?? 1), novas: Number(m[4] ?? 1), linha: Number(m[3]) }
      if (![hunk.antigas,hunk.novas,hunk.linha].every(Number.isSafeInteger)) { erros.push('contagem de hunk inválida'); hunk = null }
    }
  }
  concluir()
  return { arquivos, completo: erros.length === 0, erros }
}

// Verifica identidade do head e existência de linha no lado novo do diff, sem afirmar que a
// descrição do achado corresponde ao conteúdo. Não publica comentários.
export function validarAncora({ patch, caminho, linha, headEsperado, headAtual, conteudoArquivo } = {}) {
  if (typeof headEsperado !== 'string' || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(headEsperado) || headEsperado !== headAtual)
    return { ok: false, motivo: 'head ausente, inválido ou alterado' }
  if (typeof caminho !== 'string' || !caminho || caminho.startsWith('/') || caminho.split('/').some(p => p === '..' || p === '.') || !Number.isSafeInteger(linha) || linha < 1)
    return { ok: false, motivo: 'caminho ou linha inválidos' }
  if (typeof conteudoArquivo !== 'string') return { ok: false, motivo: 'arquivo do head indisponível' }
  if (typeof patch !== 'string') return { ok: false, motivo: 'diff indisponível' }
  const diff = linhasDoDiff(patch)
  if (!diff.completo) return { ok: false, motivo: 'diff incompleto ou inválido' }
  const linhas = conteudoArquivo.split('\n')
  if (conteudoArquivo.endsWith('\n')) linhas.pop()
  if (linha > linhas.length || !diff.arquivos.get(caminho)?.has(linha)) return { ok: false, motivo: 'linha não está no lado novo do diff no head' }
  if (diff.arquivos.get(caminho).get(linha) !== linhas[linha - 1]) return { ok: false, motivo: 'conteúdo do diff diverge do arquivo' }
  return { ok: true, linhaDoArquivo: linha }
}
