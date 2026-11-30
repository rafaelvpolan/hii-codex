// Políticas determinísticas do laço; o executor ainda não está integrado.
export const VOLTAS_ABSOLUTO_PADRAO = 30
const inteiro = (v, minimo) => Number.isSafeInteger(v) && v >= minimo

export function freioDeVoltas({ volta, teto, semProgresso, tetoAbsoluto = VOLTAS_ABSOLUTO_PADRAO }) {
  if (!inteiro(volta, 0) || !inteiro(teto, 1) || !inteiro(tetoAbsoluto, 1) ||
      (semProgresso !== undefined && !inteiro(semProgresso, 0))) throw new TypeError('contagem ou limite de voltas inválido')
  if (semProgresso !== undefined && semProgresso >= teto)
    return `teto de ${teto} voltas do laco atingido sem progresso (${semProgresso} volta(s) seguida(s))`
  if (semProgresso === undefined && volta > teto)
    return `teto de ${teto} voltas do laco atingido sem certificar`
  if (volta > tetoAbsoluto) return `teto absoluto de ${tetoAbsoluto} voltas do laco atingido`
  return null
}

export function houveProgresso(antes, depois) {
  for (const foto of [antes, depois]) {
    if (!(foto?.microtasks instanceof Set) || !(foto?.criterios instanceof Set) || !inteiro(foto.abertos, 0))
      throw new TypeError('foto de progresso inválida')
  }
  const novas = [...depois.microtasks].filter(id => !antes.microtasks.has(id))
  const criterios = [...depois.criterios].filter(id => !antes.criterios.has(id))
  return [
    ...(novas.length ? [`microtask do plano concluida (${novas.join(', ')})`] : []),
    ...(criterios.length ? [`criterio obrigatorio passou a passar (${criterios.join(', ')})`] : []),
    ...(depois.abertos < antes.abertos ? [`achados abertos ${antes.abertos} -> ${depois.abertos}`] : []),
  ]
}

export function testesQueMudaramDepoisDoVermelho(estado) {
  const v = estado?.verde
  if (!v || v.aprovado || !Array.isArray(v.resultados)) return []
  const ruins = v.resultados.filter(r => r.estado !== 'verde')
  if (!ruins.length || ruins.some(r => r.estado !== 'mudou' || typeof r.microtask !== 'string' || !r.microtask)) return []
  return [...new Set(ruins.map(r => r.microtask))]
}

export function gateLimpoNaArvore(estado, fingerprint) {
  if (typeof fingerprint !== 'string' || !fingerprint || estado?.status !== 'REVIEWED' || !Array.isArray(estado?.zambot?.historico)) return false
  const ultima = estado.zambot.historico.at(-1)
  return ultima?.acao === 'seguir' && ultima?.token?.fingerprint === fingerprint
}
