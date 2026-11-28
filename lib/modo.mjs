// Recomendação conservadora; não substitui a análise do pedido e do diff.
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function recomendar(objetivo, arquivos = []) {
  const texto = norm(objetivo).split(/[.;!?\n,]+|\b(?:mas|porem|contudo|entretanto)\b/).map(s => s.replace(/\b(?:sem|nao|nem|evitar|fora)\b.*$/, '')).join(' ')
  const alto = /\b(fila|queue|job|cron|concorrencia|race|lock|trava|retry|idempotencia|migration|schema|auth|autenticacao|autorizacao|pagamento|webhook|transacao|transaction|lease|compare.and.set)\b/
  const medio = /\b(tenant|cache|calibracao|amostra|endpoint|rota|controller)\b/
  const caminhos = arquivos.join(' ').toLowerCase()
  if (!objetivo.trim() && !arquivos.length) return { modo: 'gate', motivo: 'escopo vazio' }
  if (alto.test(texto) || /(?:^|[\s/])(migrations?|auth|security)(?:[\s/]|$)/.test(caminhos)) return { modo: 'gate', motivo: 'sinal de risco alto' }
  if (medio.test(texto)) return { modo: 'direto', motivo: 'superficie, dados ou isolamento de tenant' }
  if (arquivos.length && arquivos.every(a => /\.(md|mdx|txt|rst)$/i.test(a))) return { modo: 'simples', motivo: 'arquivos documentais sem sinal de risco' }
  return { modo: 'direto', motivo: 'escopo sem classificação segura' }
}
