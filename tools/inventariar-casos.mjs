import { parse } from '@babel/parser'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'

// Inventário sintático, não resolve aliases, nomes sombreados nem execução dinâmica.
export function declaracoesDeTeste(fonte) {
  const ast = parse(fonte, { sourceType: 'unambiguous' })
  const resultados = []
  function visitar(no) {
    if (!no || typeof no !== 'object') return
    if (no.type === 'CallExpression') {
      const alvo = no.callee
      const direto = alvo?.type === 'Identifier' && ['test', 'it'].includes(alvo.name)
      const metodo = alvo?.type === 'MemberExpression' && !alvo.computed && alvo.object?.type === 'Identifier' && ['test', 'it'].includes(alvo.object.name) && alvo.property?.type === 'Identifier' ? alvo.property.name : null
      if (direto || metodo) {
        const nome = no.arguments[0]
        const literal = nome?.type === 'StringLiteral' ? nome.value : null
        const ids = literal === null ? [] : [...new Set([...literal.matchAll(/\bE-(\d+)\b/g)].map(m => `E-${Number(m[1])}`))]
        const opcoes = no.arguments[1]
        const skip = metodo === 'skip' || metodo === 'todo' || opcoes?.type === 'ObjectExpression' && opcoes.properties.some(p => !p.computed && (p.key?.name === 'skip' || p.key?.value === 'skip' || p.key?.name === 'todo' || p.key?.value === 'todo'))
        resultados.push({ linha: no.loc.start.line, coluna: no.loc.start.column + 1, metodo: metodo ?? 'test', titulo: literal === null ? 'dinâmico ou ausente' : 'literal', ids, skip: !!skip })
      }
    }
    for (const [chave, valor] of Object.entries(no)) {
      if (['loc', 'tokens', 'comments', 'extra', 'leadingComments', 'trailingComments', 'innerComments'].includes(chave)) continue
      if (Array.isArray(valor)) for (const filho of valor) visitar(filho)
      else if (valor && typeof valor === 'object') visitar(valor)
    }
  }
  visitar(ast.program)
  return resultados.sort ( (a,b) => a.linha - b.linha || a.coluna - b.coluna )
}

export function gerarInventario(origem) {
  const raiz = resolve(origem)
  const git = (...args) => execFileSync('git', ['-C', raiz, ...args], { encoding: 'utf8' })
  if (git('rev-parse', 'HEAD').trim() !== PIN) throw new Error('origem fora do commit fixado')
  git('diff', '--quiet', 'HEAD', '--', 'hii/test')
  const caminhos = git('ls-files', '-z', '--', 'hii/test').split('\0').filter(p => p.endsWith('.test.mjs')).sort()
  const digest = createHash('sha256'), linhas = []
  for (const caminho of caminhos) {
    const fonte = readFileSync(resolve(raiz, caminho), 'utf8')
    digest.update(caminho).update('\0').update(fonte).update('\0')
    for (const item of declaracoesDeTeste(fonte)) {
      const url = `https://github.com/rafaelvpolan/hii-claude/blob/${PIN}/${caminho}#L${item.linha}`
      linhas.push(`| [${caminho.slice('hii/test/'.length)}:${item.linha}:${item.coluna}](${url}) | ${item.metodo} | ${item.titulo} | ${item.ids.join(', ') || '—'} | ${item.skip ? 'possível skip/todo' : 'não identificado'} | Não verificado individualmente por este inventário |`)
    }
  }
  return [
    '# Inventário sintático de casos históricos', '',
    `Origem: commit \`${PIN}\`; impressão dos arquivos de teste: \`${digest.digest('hex')}\`.`, '',
    'Gerado por `node tools/inventariar-casos.mjs --origem <checkout> --saida docs/inventario-casos.md`. Não publica títulos nem conteúdo da origem.', '',
    'Cada linha é uma chamada sintática direta de `test` ou `it`, inclusive métodos. A análise não resolve aliases ou identificadores sombreados e não cobre `t.test`, chamadas indiretas ou quantidade gerada por laços. IDs vêm apenas de títulos literais. A coluna de skip detecta opções sintáticas, não sua avaliação. A classificação não informa se o caso foi executado pelo seletor: consulte [auditoria dos testes](auditoria-testes.md) e [evidências históricas](evidencias-historico.md).', '',
    '| Declaração na origem | Forma | Título | IDs literais | Skip/todo | Evidência por caso |',
    '| --- | --- | --- | --- | --- | --- |', ...linhas, '',
    `Total: ${linhas.length} declarações sintáticas em ${caminhos.length} arquivos de teste.`, ''
  ].join('\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.length !== 4 || args[0] !== '--origem' || args[2] !== '--saida') throw new Error('uso: --origem <checkout> --saida <arquivo>')
  const texto = gerarInventario(args[1])
  writeFileSync(args[3], texto)
  process.stdout.write(texto.match(/Total: .*\n$/)?.[0] ?? '')
}
