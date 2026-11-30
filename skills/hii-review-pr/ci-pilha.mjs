// Resumo conservador: check ignorado ou desconhecido não prova execução.
export function resumoDoCi(checks) {
  const lista = Array.isArray(checks) ? checks : []
  const nome = c => c.workflow ? `${c.workflow} / ${c.name}` : c.name
  const falhas = lista.filter(c => ['fail', 'cancel'].includes(c.bucket)).map(nome)
  const pendentes = lista.filter(c => !['pass', 'fail', 'cancel'].includes(c.bucket)).map(nome)
  return { total: lista.length, verde: lista.length > 0 && !falhas.length && !pendentes.length, falhas, pendentes }
}
