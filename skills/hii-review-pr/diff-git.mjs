import { spawnSync } from 'node:child_process'
import { classificar } from './triagem.mjs'

// Falha inteiramente se qualquer registro estiver truncado ou for ambíguo.
export function lerNumstatZ(saida) {
  if (typeof saida !== 'string') throw new TypeError('numstat deve ser texto')
  if (!saida) return []
  if (!saida.endsWith('\0')) throw new Error('numstat truncado')
  const partes = saida.slice(0, -1).split('\0'), arquivos = []
  for (let i = 0; i < partes.length; i++) {
    const m = /^(\d+|-)\t(\d+|-)\t([\s\S]*)$/.exec(partes[i])
    if (!m || (m[1] === '-') !== (m[2] === '-')) throw new Error('registro numstat inválido')
    const additions = m[1] === '-' ? NaN : Number(m[1]), deletions = m[2] === '-' ? NaN : Number(m[2])
    if (m[1] !== '-' && (!Number.isSafeInteger(additions) || !Number.isSafeInteger(deletions))) throw new Error('contagem numstat inválida')
    if (m[3]) arquivos.push({ path: m[3], additions, deletions, status: 'modified' })
    else {
      const anterior = partes[++i], novo = partes[++i]
      if (!anterior || !novo) throw new Error('renomeação numstat truncada')
      arquivos.push({ path: novo, additions, deletions, status: 'renamed', anterior })
    }
  }
  return arquivos
}

const shaValido = s => typeof s === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(s)

// A identidade do head remoto deve ser obtida e revalidada pelo chamador.
export function diffPorGit({ raiz, base, head, headEsperado, maxBytes = 32 * 1024 * 1024 } = {}) {
  if (!raiz || !shaValido(base) || !shaValido(head) || !shaValido(headEsperado) || head !== headEsperado)
    return { ok: false, motivo: 'base ou head inválido ou head alterado' }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) return { ok: false, motivo: 'limite de diff inválido' }
  const executar = args => {
    const r = spawnSync('git', args, { cwd: raiz, encoding: null, maxBuffer: maxBytes, timeout: 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
    if (r.error || r.status !== 0) throw new Error('comando git falhou ou excedeu limite')
    return new TextDecoder('utf-8', { fatal: true }).decode(r.stdout)
  }
  try {
    const mergeBase = executar(['merge-base', base, head]).trim()
    if (!shaValido(mergeBase)) throw new Error('merge-base inválida')
    const opcoes = ['diff', '--no-ext-diff', '--no-textconv', '-M']
    const arquivos = lerNumstatZ(executar([...opcoes, '--numstat', '-z', mergeBase, head]))
    const diff = executar([...opcoes, '--no-color', mergeBase, head])
    return { ok: true, arquivos, diff, mergeBase, head }
  } catch (e) { return { ok: false, motivo: `fallback Git indisponível: ${e.message}` } }
}

export function classificarComFallbackGit(pr, opcoes) {
  const resultado = diffPorGit(opcoes)
  if (!resultado.ok) return { ...resultado, triagem: classificar({ ...pr, arquivos: [], diff: '', motivoDoDiff: resultado.motivo }) }
  return { ...resultado, triagem: classificar({ ...pr, arquivos: resultado.arquivos, diff: resultado.diff }) }
}
