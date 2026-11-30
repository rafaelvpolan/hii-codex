// A pilha de fatias e a lente de testes: a analise "precisa ser avaliada em conjunto?" (E-227, DEC-37).
//
// O E-226 tirava a lente de testes de um PR de baixo quando TODO arquivo de producao dele casava POR NOME com
// teste de PR posterior. Medido na pilha real (#2147-#2166, 20 PRs), 49 de 381 arquivos casam por nome e nenhum
// PR tem todos: componente e hook sao cobertos por teste de tela com nome de feature (`overview.test.tsx`), e o
// nome nao liga os dois. A evidencia forte e o IMPORT: o teste que importa o modulo. Aqui, para cada arquivo de
// PRODUCAO de cada PR da fatia, procura-se a evidencia de cobertura, da mais forte para a mais fraca, e se GUARDA
// qual foi a usada:
//
//   import   teste (`*.test.*`, `*.spec.*`, ou arquivo de `__tests__/` que chama o runner) de PR da fatia — o
//            proprio ou posterior — que importa o modulo. O teste e lido na arvore do head do PR dele (`git show`);
//            o import relativo e o alias de `tsconfig`/`jsconfig` do pacote se resolvem (so o simples), e o
//            re-export por `index` vale UM nivel. Import so de tipo e modulo que o teste MOCKA (vi.mock/jest.mock)
//            nao contam: o teste nao exercita o que ele troca.
//   nome     o casamento por nome do E-226 (`testeCasaPorNome`), mantido como evidencia (b).
//   pasta    teste na mesma pasta de feature de topo do arquivo: so INDICIO, nunca dispensa lente.
//
// O que a analise nao le com certeza e `indeterminado` (fail-closed, a lente fica): teste que nao deu para ler,
// alias que nao se resolve com certeza (nunca vira "coberto"), arquivo de linguagem sem leitor de import. A
// analise nunca diz "coberto" sem evidencia, e import prova que o teste TOCA o modulo, nao que ele basta: a
// suficiencia e da lente de testes (a da pilha, ou a de cada PR).
//
// O segundo sentido de "em conjunto" e a execucao: o CI do head do TOPO roda a suite inteira da pilha, e e a
// verdade deterministica de que os testes passam; PR de baixo cujo CI corta testes nao e prova. `execucaoDaPilha`
// le o CI do topo e confere, por git, que cada PR de baixo e ancestral do topo.
//
// Autocontido como o apoio: so o proprio vocabulario, `node`, `gh` e `git`; nao importa o motor.
import { builtinModules, createRequire } from 'node:module'
import { posix, isAbsolute, join } from 'node:path'
import { resumoDoCi } from './ci-pilha.mjs'
import { categoriaDoArquivo, testeCasaPorNome } from './triagem.mjs'

// A skill instalada fica fora do clone; suas dependências pertencem ao clone configurado.
const homeDoMotor = process.env.HII_CODEX_HOME
if (homeDoMotor && !isAbsolute(homeDoMotor)) throw new Error('HII_CODEX_HOME deve ser absoluto')
const carregar = createRequire(homeDoMotor ? join(homeDoMotor, 'package.json') : import.meta.url)
const { parse } = carregar('@babel/parser')

/** "Pilha grande" e fatia com MAIS que isto de PRs (flag `--pilha-grande <n>`). */
export const LIMIAR_DE_PILHA_GRANDE = 3
export const MODOS_DE_TESTES = Object.freeze(['paralelo', 'serie', 'conjunto'])
/** O id da lente unica da pilha; o rotulo no despacho e `#<topo>:testes-pilha`. */
export const LENTE_DA_PILHA = 'testes-pilha'
export const rotuloDaLenteDaPilha = topo => `#${topo}:${LENTE_DA_PILHA}`
export const fraseDosTestesEmConjunto = topo => `testes: avaliados em conjunto na lente ${rotuloDaLenteDaPilha(topo)}`

/** A fatia e grande? (mais PRs que o limiar) @param {readonly unknown[]} prs @param {number} [limiar] */
export const fatiaGrande = (prs, limiar = LIMIAR_DE_PILHA_GRANDE) => prs.length > limiar

const EXTENSOES = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']
const FONTE_JS = /\.[cm]?[jt]sx?$/
const NOME_DE_TESTE = /\.(?:test|spec)\.[cm]?[jt]sx?$/
const EM_TESTS = /(?:^|\/)__tests__\//
const CHAMA_O_RUNNER = /\b(?:describe|it|test|suite)(?:\.(?:each|only|skip|concurrent))?\s*[(`]/
const ARQUIVO_INDEX = /(?:^|\/)index\.[cm]?[jt]sx?$/
const BUILTINS = new Set(builtinModules.flatMap(m => [m, `node:${m}`]))

// --- ler o codigo sem os comentarios ---

/**
 * O texto sem comentario de linha e de bloco, com as strings (aspas, crase) intactas: um `import` citado em
 * comentario nao e import. O que um literal de regex confunde, o scanner nao desfaz — erra para o lado de ler
 * menos, nunca de inventar import.
 * @param {string} fonte
 */
export function semComentarios(fonte) {
  const s = String(fonte ?? '')
  let saida = ''
  for (let i = 0; i < s.length;) {
    const c = s[i]
    const n = s[i + 1]
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; continue }
    if (c === '/' && n === '*') { const fim = s.indexOf('*/', i + 2); i = fim === -1 ? s.length : fim + 2; saida += ' '; continue }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1
      while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; j++ }
      saida += s.slice(i, j + 1)
      i = j + 1
      continue
    }
    saida += c
    i++
  }
  return saida
}

/** Lê JSONC sem tratar conteúdo de string como comentário ou vírgula final. */
export function lerJsonc(texto) {
  const s = String(texto ?? '')
  const comentario = i => {
    if (s[i] !== '/' || !['/', '*'].includes(s[i + 1])) return -1
    if (s[i + 1] === '/') { const fim = s.indexOf('\n', i + 2); return fim < 0 ? s.length : fim }
    const fim = s.indexOf('*/', i + 2)
    if (fim < 0) throw new Error('comentário não terminado')
    return fim + 2
  }
  try {
    let saida = ''
    for (let i = 0; i < s.length;) {
      if (s[i] === '"') {
        const inicio = i++
        while (i < s.length && s[i] !== '"') i += s[i] === '\\' ? 2 : 1
        if (i >= s.length) return null
        saida += s.slice(inicio, ++i); continue
      }
      const fim = comentario(i)
      if (fim >= 0) { saida += ' '; i = fim; continue }
      if (s[i] === ',') {
        let j = i + 1
        for (;;) {
          while (j < s.length && /\s/.test(s[j])) j++
          const proximo = comentario(j)
          if (proximo < 0) break
          j = proximo
        }
        if (s[j] === '}' || s[j] === ']') { i++; continue }
      }
      saida += s[i++]
    }
    return JSON.parse(saida)
  } catch { return null }
}

/** Extrai imports de uma árvore sintática; código inválido é inconclusivo. */
export function especificadoresDe(fonte) {
  let ast
  try { ast = parse(String(fonte ?? ''), { sourceType: 'unambiguous', plugins: ['typescript', 'jsx', 'decorators-legacy'] }) }
  catch { return { importa: [], mockados: [], erro: 'sintaxe não interpretável' } }
  const importa = [], mockados = []
  const literal = no => no?.type === 'StringLiteral' ? no.value : null
  const membros = (no, nomes) => no?.type === 'MemberExpression' && !no.computed && no.object?.type === 'Identifier' && nomes.includes(no.object.name) && no.property?.type === 'Identifier' ? no.property.name : null
  const visitar = no => {
    if (!no || typeof no !== 'object') return
    if (Array.isArray(no)) { for (const x of no) visitar(x); return }
    if (no.type === 'ImportDeclaration' && no.importKind !== 'type' && (!no.specifiers.length || no.specifiers.some(x => x.importKind !== 'type'))) importa.push({ spec: no.source.value, via: 'import' })
    if ((no.type === 'ExportNamedDeclaration' || no.type === 'ExportAllDeclaration') && no.source && no.exportKind !== 'type' && (!no.specifiers?.length || no.specifiers.some(x => x.exportKind !== 'type'))) importa.push({ spec: no.source.value, via: 'reexport' })
    if (no.type === 'ImportExpression') { const spec = literal(no.source); if (spec !== null) importa.push({ spec, via: 'import' }) }
    if (no.type === 'CallExpression') {
      const spec = literal(no.arguments?.[0]), metodo = membros(no.callee, ['jest', 'vi'])
      if (spec !== null) {
        if (no.callee?.type === 'Import' || (no.callee?.type === 'Identifier' && no.callee.name === 'require')) importa.push({ spec, via: 'import' })
        else if (['requireActual', 'importActual'].includes(metodo)) importa.push({ spec, via: 'import', real: true })
        else if (['mock', 'doMock'].includes(metodo)) mockados.push(spec)
      }
    }
    for (const [chave, valor] of Object.entries(no)) if (!['loc','start','end','extra','comments','tokens','errors'].includes(chave)) visitar(valor)
  }
  try { visitar(ast.program) } catch { return { importa: [], mockados: [], erro: 'árvore sintática não interpretável' } }
  return { importa, mockados }
}

// --- a arvore do head de um PR, lida por git ---

/**
 * O leitor da arvore de cada PR da fatia: a lista de arquivos (`git ls-tree`) e o conteudo (`git show`) no head
 * `refs/review/<n>`. O head local tem de ser o que a guarda registrou; senao nada daquele PR se le (fail-closed:
 * o que o codigo nao le com certeza vira `indeterminado`).
 * @param {{ git: Function, ref: (n: number) => string, head?: (n: number) => string | undefined }} o
 */
export function leitorDeGit(o) {
  const arvores = new Map()
  const conteudos = new Map()
  const headDeConfianca = new Map()
  const confere = n => {
    if (!headDeConfianca.has(n)) {
      const esperado = o.head?.(n)
      const lido = o.git(['rev-parse', '--verify', '-q', `${o.ref(n)}^{commit}`])
      headDeConfianca.set(n, lido.ok && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(esperado ?? '') && lido.stdout.trim() === esperado ? esperado : null)
    }
    return headDeConfianca.get(n)
  }
  return {
    /** O conjunto de arquivos do head do PR, ou null se nao se leu. */
    arvore(n) {
      if (!arvores.has(n)) {
        const r = confere(n) ? o.git(['ls-tree', '-r', '--name-only', '-z', headDeConfianca.get(n)]) : null
        arvores.set(n, r?.ok ? new Set(r.stdout.split('\0').filter(Boolean)) : null)
      }
      return arvores.get(n)
    },
    /** O conteudo do arquivo no head do PR, ou null (ausente ou ilegivel). */
    ler(n, caminho) {
      const chave = `${n}:${caminho}`
      if (!conteudos.has(chave)) {
        const r = confere(n) ? o.git(['show', `${headDeConfianca.get(n)}:${caminho}`]) : null
        conteudos.set(chave, r?.ok ? r.stdout : null)
      }
      return conteudos.get(chave)
    },
  }
}

// --- resolver um especificador ---

const candidatosDe = base => {
  const lista = [base]
  const js = base.match(/^(.*)\.(js|jsx|mjs|cjs)$/)
  if (js) lista.push(...{ js: ['.ts', '.tsx'], jsx: ['.tsx'], mjs: ['.mts'], cjs: ['.cts'] }[js[2]].map(e => js[1] + e))
  lista.push(...EXTENSOES.map(e => base + e), ...EXTENSOES.map(e => `${base}/index${e}`))
  return lista
}
const achaNaArvore = (base, arvore) => candidatosDe(posix.normalize(base)).find(c => arvore.has(c)) ?? null

const subindo = dir => { const lista = []; for (let d = dir; ; d = posix.dirname(d)) { lista.push(d === '.' ? '' : d); if (d === '.' || d === '/' || d === '') break } return lista }
const juntar = (dir, nome) => (dir ? `${dir}/${nome}` : nome)

/**
 * A configuracao de caminhos (`paths`, `baseUrl`) que vale para um arquivo: o `tsconfig.json`/`jsconfig.json` mais
 * proximo subindo da pasta dele, mais os configs que ele referencia (`references`, `extends` relativo, ate 3
 * niveis). So o simples: chave igual (`@a`) ou com um `*` (`@a/*`); chave repetida com alvos diferentes e ambigua
 * e nao se resolve. Config ilegivel ou ausente: `lido: false`.
 * @returns {{ lido: boolean, caminhos: { chave: string, alvos: string[] }[], baseUrls: string[], dependencias: Set<string> | null }}
 */
function configDoArquivo(arquivo, n, leitor, arvore, cache) {
  const dir = posix.dirname(arquivo)
  const chaveDoCache = `${n}:${dir}`
  if (cache.has(chaveDoCache)) return cache.get(chaveDoCache)
  const pastas = subindo(dir === '.' ? '' : dir)
  const lerJson = caminho => (arvore.has(caminho) ? lerJsonc(leitor.ler(n, caminho) ?? '') : null)
  let inicio = null
  for (const p of pastas) { const c = ['tsconfig.json', 'jsconfig.json'].map(x => juntar(p, x)).find(x => arvore.has(x)); if (c) { inicio = c; break } }
  const caminhos = []
  const baseUrls = []
  const vistos = new Set()
  let lido = false
  const visita = (config, prof) => {
    if (!config || vistos.has(config) || prof > 3) return
    vistos.add(config)
    const j = lerJson(config)
    if (!j) return
    lido = true
    const base = posix.dirname(config) === '.' ? '' : posix.dirname(config)
    const opcoes = j.compilerOptions ?? {}
    const raiz = opcoes.baseUrl ? posix.normalize(juntar(base, opcoes.baseUrl)) : null
    if (raiz !== null) baseUrls.push(raiz === '.' ? '' : raiz)
    for (const [chave, alvos] of Object.entries(opcoes.paths ?? {})) {
      if (!Array.isArray(alvos)) continue
      caminhos.push({ chave, alvos: alvos.filter(a => typeof a === 'string').map(a => posix.normalize(juntar(raiz ?? base, a))) })
    }
    for (const r of j.references ?? []) if (typeof r?.path === 'string') visita(r.path.endsWith('.json') ? posix.normalize(juntar(base, r.path)) : posix.normalize(juntar(base, `${r.path}/tsconfig.json`)), prof + 1)
    const ext = typeof j.extends === 'string' && j.extends.startsWith('.') ? j.extends : null
    if (ext) visita(posix.normalize(juntar(base, ext.endsWith('.json') ? ext : `${ext}.json`)), prof + 1)
  }
  visita(inicio, 0)
  let dependencias = null
  for (const p of pastas) {
    const pkg = juntar(p, 'package.json')
    if (!arvore.has(pkg)) continue
    const j = lerJson(pkg)
    if (!j) continue
    dependencias = new Set(['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'].flatMap(k => Object.keys(j[k] ?? {})))
    break
  }
  const r = { lido, caminhos, baseUrls, dependencias }
  cache.set(chaveDoCache, r)
  return r
}

const nomeDoPacote = spec => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0])

/**
 * O alvo da chave de `paths` para o especificador: `null` se nenhuma chave casa; `{ ambigua: true }` se a mesma
 * chave aparece em dois configs com alvos diferentes (nao se resolve com certeza); senao as bases a tentar.
 */
function viaCaminhos(spec, caminhos) {
  const casa = caminhos.filter(({ chave }) => {
    const estrelas = chave.split('*').length - 1
    if (estrelas === 0) return spec === chave
    if (estrelas > 1) return false
    const [pre, pos] = chave.split('*')
    return spec.length >= pre.length + pos.length && spec.startsWith(pre) && spec.endsWith(pos)
  })
  if (!casa.length) return null
  if (new Set(casa.filter(c => c.chave === casa[0].chave).map(c => JSON.stringify(c.alvos))).size > 1) return { ambigua: true, bases: [] }
  const mapeados = casa.flatMap(({ chave, alvos }) => {
    const [pre, pos] = chave.split('*')
    const meio = chave.includes('*') ? spec.slice(pre.length, spec.length - pos.length) : ''
    return alvos.map(a => a.replace('*', meio))
  })
  return { ambigua: false, bases: [...new Set(mapeados)] }
}

/**
 * Para onde um especificador aponta, no head do PR `n`.
 * @returns {{ estado: 'ok', alvo: string } | { estado: 'ausente' | 'externo' } | { estado: 'nao-resolvido', motivo: string }}
 */
export function resolverEspecificador(spec, de, n, leitor, cache) {
  const arvore = leitor.arvore(n)
  if (!arvore) return { estado: 'nao-resolvido', motivo: 'arvore do head ilegivel' }
  // `./x.scss?raw` (query do bundler) e `virtual:x`, URL e caminho absoluto nao sao modulo do repo
  const limpo = spec.replace(/[?#].*$/, '')
  if (limpo.startsWith('.')) {
    const achado = achaNaArvore(juntar(posix.dirname(de) === '.' ? '' : posix.dirname(de), limpo), arvore)
    return achado ? { estado: 'ok', alvo: achado } : { estado: 'ausente' }
  }
  if (spec.startsWith('node:') || BUILTINS.has(spec) || /^[a-z][\w+.-]*:/i.test(spec) || spec.startsWith('/')) return { estado: 'externo' }
  const cfg = configDoArquivo(de, n, leitor, arvore, cache.config)
  const mapa = viaCaminhos(spec, cfg.caminhos)
  if (mapa?.ambigua) return { estado: 'nao-resolvido', motivo: `alias "${spec}" ambiguo (a chave de paths tem alvos diferentes em dois configs)` }
  if (mapa) {
    for (const b of mapa.bases) { const achado = achaNaArvore(b, arvore); if (achado) return { estado: 'ok', alvo: achado } }
    return { estado: 'ausente' }
  }
  for (const raiz of cfg.baseUrls) { const achado = achaNaArvore(juntar(raiz, spec), arvore); if (achado) return { estado: 'ok', alvo: achado } }
  const pacote = nomeDoPacote(spec)
  if (cfg.dependencias?.has(pacote)) return { estado: 'externo' }
  // alias de projeto (`@/x`, `~/x`, `#x`), ou nome que nenhum package.json declara e nenhum `paths` explica: nao se
  // sabe para onde aponta, e "nao sei" nunca vira cobertura
  const pareceAlias = /^(?:@\/|~\/|#|\$\/)/.test(spec) || (cfg.dependencias !== null && !cfg.dependencias.has(pacote))
  if (pareceAlias) return { estado: 'nao-resolvido', motivo: cfg.lido || cfg.caminhos.length ? `alias "${spec}" sem chave em paths` : `alias "${spec}" sem tsconfig/jsconfig legivel` }
  return { estado: 'externo' }
}

// --- o teste ---

/** O arquivo e de teste que se le (nome `.test.`/`.spec.`, ou arquivo de `__tests__/` que chama o runner)? @param {string} caminho @param {string | null} conteudo */
export function ehArquivoDeTeste(caminho, conteudo) {
  if (!FONTE_JS.test(caminho) || /\.snap$/.test(caminho)) return false
  if (NOME_DE_TESTE.test(caminho)) return true
  return EM_TESTS.test(caminho) && typeof conteudo === 'string' && CHAMA_O_RUNNER.test(semComentarios(conteudo))
}

/**
 * O que um arquivo de teste toca: os modulos que ele importa (por import direto e por re-export de UM nivel de
 * `index`), menos os que ele mocka, e o que nao se resolveu com certeza.
 */
function alvosDoTeste(teste, pr, leitor, cache) {
  const conteudo = leitor.ler(pr, teste)
  if (conteudo === null) return { teste, pr, lido: false, alvos: new Map(), naoResolvidos: [] }
  const leitura = especificadoresDe(conteudo)
  if (leitura.erro) return { teste, pr, lido: false, alvos: new Map(), naoResolvidos: [] }
  const { importa, mockados } = leitura
  const arvore = leitor.arvore(pr)
  const alvos = new Map()
  const naoResolvidos = []
  const marca = (alvo, via) => { if (!alvos.has(alvo)) alvos.set(alvo, via) }
  const aponta = (spec, de) => resolverEspecificador(spec, de, pr, leitor, cache)
  const mockadosResolvidos = new Set(mockados.map(m => aponta(m, teste)).filter(r => r.estado === 'ok').map(r => r.alvo))
  const reais = new Set(importa.filter(i => i.real).map(i => { const r = aponta(i.spec, teste); return r.estado === 'ok' ? r.alvo : null }).filter(Boolean))
  for (const i of importa) {
    const r = aponta(i.spec, teste)
    if (r.estado === 'nao-resolvido') { naoResolvidos.push({ spec: i.spec, motivo: r.motivo }); continue }
    if (r.estado !== 'ok') continue
    if (mockadosResolvidos.has(r.alvo) && !reais.has(r.alvo)) continue
    marca(r.alvo, 'direto')
    if (ARQUIVO_INDEX.test(r.alvo) && arvore?.has(r.alvo)) {
      const barril = leitor.ler(pr, r.alvo)
      if (barril === null) { naoResolvidos.push({ spec: i.spec, motivo: `index ${r.alvo} ilegivel` }); continue }
      const leituraBarril = especificadoresDe(barril)
      if (leituraBarril.erro) { naoResolvidos.push({ spec: i.spec, motivo: `index ${r.alvo} com sintaxe não interpretável` }); continue }
      for (const re of leituraBarril.importa.filter(x => x.via === 'reexport')) {
        const rr = aponta(re.spec, r.alvo)
        if (rr.estado === 'nao-resolvido') { naoResolvidos.push({ spec: re.spec, motivo: `${rr.motivo} (em ${r.alvo})` }); continue }
        if (rr.estado === 'ok' && !(mockadosResolvidos.has(rr.alvo) && !reais.has(rr.alvo))) marca(rr.alvo, `reexport:${r.alvo}`)
      }
    }
  }
  return { teste, pr, lido: true, alvos, naoResolvidos }
}

// --- a pasta de feature (so indicio) ---

const CONTAINERS_DE_FEATURE = new Set(['features', 'modules', 'pages', 'screens', 'routes', 'domains', 'apps'])
const BALDES_GENERICOS = new Set(['components', 'hooks', 'utils', 'lib', 'libs', 'types', 'services', 'styles', 'assets', 'common', 'shared', 'constants', 'helpers', 'test', 'tests', '__tests__', 'config'])

/**
 * A pasta de feature de topo de um caminho: `<pacote>/<container>/<nome>` quando ha um container de feature
 * (`features/performance`), senao a primeira pasta depois de `src` que nao e um balde generico (`components`,
 * `utils`...). Sem pasta de feature: null (nao ha indicio).
 * @param {string} caminho
 */
export function pastaDeFeature(caminho) {
  const partes = String(caminho).split('/')
  if (partes.length < 3) return null
  const pacote = partes[0]
  const resto = partes.slice(1, -1)
  const dentro = resto[0] === 'src' ? resto.slice(1) : resto
  if (!dentro.length) return null
  if (CONTAINERS_DE_FEATURE.has(dentro[0])) return dentro.length >= 2 ? `${pacote}/${dentro[0]}/${dentro[1]}` : null
  return BALDES_GENERICOS.has(dentro[0]) ? null : `${pacote}/${dentro[0]}`
}

// --- a analise ---

/**
 * Para cada arquivo de producao de cada PR da fatia, a evidencia de cobertura mais forte entre os testes do
 * proprio PR e dos posteriores, e os vereditos da fatia. Tudo por leitura: sem leitura, `indeterminado`.
 * @param {readonly { pr: number, arquivos: readonly { path: string, status?: string }[] }[]} pilha de baixo para cima
 * @param {{ leitor: ReturnType<typeof leitorDeGit> }} o
 */
export function analisarTestesDaPilha(pilha, { leitor }) {
  const cache = { config: new Map() }
  const prs = pilha.map(p => p.pr)
  if (prs.some(pr => !Number.isSafeInteger(pr) || pr < 1) || new Set(prs).size !== prs.length) throw new Error('pilha deve conter PRs únicos e válidos')
  const ordem = new Map(prs.map((pr, i) => [pr, i]))
  const topo = prs.at(-1)
  const ehTeste = (n, caminho) => categoriaDoArquivo(caminho) === 'teste' && ehArquivoDeTeste(caminho, FONTE_JS.test(caminho) && !NOME_DE_TESTE.test(caminho) ? leitor.ler(n, caminho) : null)
  const testes = []
  const arquivosDeTeste = []
  for (const p of pilha) {
    for (const a of p.arquivos) {
      if (categoriaDoArquivo(a.path) !== 'teste') continue
      if (a.status === 'removed' || !ehTeste(p.pr, a.path)) continue
      arquivosDeTeste.push({ pr: p.pr, path: a.path })
      testes.push(alvosDoTeste(a.path, p.pr, leitor, cache))
    }
  }
  const ilegiveis = testes.filter(t => !t.lido)
  const entradas = []
  const removidos = []
  pilha.forEach((p, i) => {
    for (const a of p.arquivos) {
      if (categoriaDoArquivo(a.path) !== 'producao') continue
      if (a.status === 'removed') { removidos.push({ pr: p.pr, arquivo: a.path }); continue }
      const dePr = testes.filter(t => ordem.get(t.pr) >= i)
      // o teste do proprio PR primeiro (nao depende de outro PR), depois o mais proximo acima, depois o nome
      const preferido = lista => [...lista].sort((x, y) => ordem.get(x.pr) - ordem.get(y.pr) || x.teste.localeCompare(y.teste))[0]
      const porImport = preferido(dePr.filter(t => t.alvos.has(a.path)))
      if (porImport) { entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'import', teste: porImport.teste, prDoTeste: porImport.pr, via: porImport.alvos.get(a.path), proprio: porImport.pr === p.pr }); continue }
      const nomes = dePr.filter(t => t.lido && testeCasaPorNome(a.path, t.teste))
      const porNome = preferido(nomes)
      if (porNome) { entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'nome', teste: porNome.teste, prDoTeste: porNome.pr, proprio: porNome.pr === p.pr }); continue }
      if (!FONTE_JS.test(a.path)) { entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'indeterminado', motivo: `sem leitor de import para ${posix.extname(a.path) || 'este tipo de arquivo'}` }); continue }
      const sombras = ilegiveis.filter(t => t.pr >= p.pr)
      const aliasPerdido = dePr.flatMap(t => t.naoResolvidos.map(x => ({ teste: t.teste, ...x })))
      if (sombras.length || aliasPerdido.length) {
        entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'indeterminado', motivo: sombras.length ? `teste ilegivel: ${sombras[0].teste}` : `${aliasPerdido[0].motivo} em ${aliasPerdido[0].teste}` })
        continue
      }
      const pasta = pastaDeFeature(a.path)
      const daPasta = pasta ? arquivosDeTeste.filter(t => ordem.get(t.pr) >= i && pastaDeFeature(t.path) === pasta && testes.some(x => x.pr === t.pr && x.teste === t.path && x.lido)) : []
      if (daPasta.length) { entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'pasta', teste: daPasta[0].path, prDoTeste: daPasta[0].pr, proprio: daPasta[0].pr === p.pr }); continue }
      entradas.push({ pr: p.pr, arquivo: a.path, evidencia: 'nenhuma' })
    }
  })
  const conta = ev => entradas.filter(e => e.evidencia === ev).length
  const entrePrs = entradas.filter(e => (e.evidencia === 'import' || e.evidencia === 'nome') && !e.proprio)
  const naoResolvidos = testes.flatMap(t => t.naoResolvidos.map(x => ({ teste: t.teste, pr: t.pr, ...x })))
  const porPr = pilha.map(p => {
    const dele = entradas.filter(e => e.pr === p.pr)
    const c = ev => dele.filter(e => e.evidencia === ev).length
    return { pr: p.pr, producao: dele.length, import: c('import'), nome: c('nome'), pasta: c('pasta'), nenhuma: c('nenhuma'), indeterminado: c('indeterminado'), testesProprios: testes.filter(t => t.pr === p.pr).length }
  })
  const prsComTestes = porPr.filter(p => p.testesProprios > 0).map(p => ({ pr: p.pr, testes: p.testesProprios }))
  const prsQueCobremOutros = [...new Set(entrePrs.map(e => e.prDoTeste))].sort((a, b) => ordem.get(a) - ordem.get(b))
  const resumo = { producao: entradas.length, import: conta('import'), nome: conta('nome'), pasta: conta('pasta'), nenhuma: conta('nenhuma'), indeterminado: conta('indeterminado'), removidos: removidos.length }
  const precisaEmConjunto = entrePrs.length > 0
  const motivo = precisaEmConjunto
    ? `${entrePrs.length} de ${resumo.producao} arquivo(s) de producao tem a cobertura (import ${entrePrs.filter(e => e.evidencia === 'import').length}, nome ${entrePrs.filter(e => e.evidencia === 'nome').length}) em teste de OUTRO PR da fatia (${prsQueCobremOutros.map(n => `#${n}`).join(', ')}): a lente de testes de um PR sozinho nao ve os dois lados`
    : `nenhum arquivo de producao tem a cobertura por import ou nome em teste de outro PR da fatia (import ${resumo.import}, nome ${resumo.nome}, so pasta ${resumo.pasta}, sem cobertura ${resumo.nenhuma}, indeterminado ${resumo.indeterminado})`
  return {
    topo, prs, resumo, porPr, prsComTestes, prsQueCobremOutros, entrePrs: entrePrs.length, precisaEmConjunto, motivo,
    testesLidos: testes.filter(t => t.lido).length, testesIlegiveis: ilegiveis.map(t => ({ pr: t.pr, teste: t.teste })),
    naoResolvidos: { total: naoResolvidos.length, exemplos: naoResolvidos.slice(0, 5) },
    arquivos: entradas, removidos,
  }
}

/**
 * Os PRs que perdem a lente de testes no modo `conjunto`: faixa media ou pesada, com a lente de testes, sem teste
 * proprio e sem duvida na triagem, nao e o topo, tem ao menos um arquivo de producao e TODO arquivo de producao dele
 * tem a cobertura por nome em teste de PR POSTERIOR da fatia. Import é apenas indício até corrigir HC-114. O mapa
 * carrega a evidencia de cada linha.
 * @param {readonly { pr: number, triagem: { faixa: string, lentes: readonly { id: string }[], sinais: { teste?: boolean, desconhecido?: boolean } } }[]} pilha
 * @param {ReturnType<typeof analisarTestesDaPilha>} analise
 * @param {{ cheio?: boolean }} [o]
 * @returns {Map<number, { arquivo: string, teste: string, pr: number, evidencia: string, via?: string }[]>}
 */
export function coberturaEmConjunto(pilha, analise, { cheio = false } = {}) {
  const cobertura = new Map()
  // Import é heurístico e pode vir de texto literal; não dispensa uma lente.
  if (cheio) return cobertura
  for (const [indice, alvo] of pilha.slice(0, -1).entries()) {
    const posteriores = new Set(pilha.slice(indice + 1).map(p => p.pr))
    const t = alvo.triagem
    if (!['media', 'pesada'].includes(t.faixa) || !t.lentes.some(l => l.id === 'testes') || t.sinais.teste || t.sinais.desconhecido) continue
    const dele = analise.arquivos.filter(e => e.pr === alvo.pr)
    if (!dele.length || !dele.every(e => e.evidencia === 'nome' && posteriores.has(e.prDoTeste))) continue
    cobertura.set(alvo.pr, dele.map(e => ({ arquivo: e.arquivo, teste: e.teste, pr: e.prDoTeste, evidencia: e.evidencia, ...(e.via && e.via !== 'direto' ? { via: e.via } : {}) })))
  }
  return cobertura
}

// --- a execucao: o CI do topo e a ancestralidade ---

/**
 * O segundo sentido de "em conjunto": o CI do head do TOPO roda a suite inteira da pilha — e a verdade
 * deterministica de que os testes passam, e vale para os PRs de baixo so se cada um e ancestral do topo (senao o
 * topo nao carrega o codigo daquele head). PR de baixo cujo CI corta testes nao e prova. A cadeia de bases e o
 * que `git merge-base --is-ancestor` confirma; sem a ref, `null` (nao se prova).
 * @param {readonly { pr: number, baseRefName?: string, headRefName?: string }[]} pilha de baixo para cima
 * @param {{ gh: Function, git: Function, repo?: string, ref: (n: number) => string }} o
 */
export function execucaoDaPilha(pilha, o) {
  const topo = pilha.at(-1)
  const lido = o.gh(['pr', 'checks', String(topo.pr), ...(o.repo ? ['--repo', o.repo] : []), '--json', 'name,state,bucket,workflow'])
  let checks = []
  let legivel = lido.ok === true
  try { checks = JSON.parse(lido.stdout || '[]'); if (!Array.isArray(checks)) { checks = []; legivel = false } } catch { legivel = false }
  const ci = resumoDoCi(checks)
  const sha = n => {
    const esperado = o.head?.(n)
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(esperado ?? '')) return null
    const lido = o.git(['rev-parse', '--verify', '-q', `${o.ref(n)}^{commit}`])
    return lido.ok && lido.stdout.trim() === esperado ? esperado : null
  }
  const shaTopo = sha(topo.pr)
  const ancestrais = pilha.slice(0, -1).map(p => {
    const anterior = sha(p.pr)
    if (!anterior || !shaTopo) return { pr: p.pr, ancestral: null }
    const r = o.git(['merge-base', '--is-ancestor', anterior, shaTopo])
    return { pr: p.pr, ancestral: r.codigo === 0 ? true : r.codigo === 1 ? false : null }
  })
  const encadeada = pilha.every((p, i) => i === 0 || !p.baseRefName || !pilha[i - 1].headRefName || p.baseRefName === pilha[i - 1].headRefName)
  const todosAncestrais = ancestrais.every(a => a.ancestral === true)
  const headTopo = o.head?.(topo.pr)
  const headConfirmado = !!shaTopo && shaTopo === headTopo && o.ciHead === headTopo
  const verde = legivel && headConfirmado ? ci.verde : null
  return {
    topo: topo.pr,
    ciDoTopo: { verde, total: ci.total, falhas: ci.falhas, pendentes: ci.pendentes, legivel },
    ancestrais, cadeiaDeBases: encadeada, todosAncestrais,
    suiteCobreAPilha: verde === true && todosAncestrais && o.coberturaDaSuite?.verificada === true && o.coberturaDaSuite.head === headTopo,
  }
}

// --- a recomendacao e as linhas ---

/**
 * O modo da lente de testes que a analise recomenda, por modo de execucao da rodada: economico -> serie; turbo ->
 * paralelo; padrao -> conjunto se a fatia precisa de leitura em conjunto E algum PR perderia a lente por cobertura
 * total (senao paralelo, em lotes). A escolha final e do humano quando a pergunta existe.
 * @param {{ precisaEmConjunto: boolean }} analise @param {number} dispensaveis quantos PRs perderiam a lente no modo conjunto
 * @param {'economico' | 'padrao' | 'turbo'} modoDaRodada
 */
export function recomendarModoDeTestes(analise, dispensaveis, modoDaRodada) {
  if (modoDaRodada === 'economico') return { modo: 'serie', motivo: 'modo economico: as lentes de testes uma por uma, em ordem da pilha (o menor pico; o mesmo total de tokens)' }
  if (modoDaRodada === 'turbo') return { modo: 'paralelo', motivo: 'modo turbo: as lentes de testes de cada PR juntas, sem limite de lote' }
  if (analise.precisaEmConjunto && dispensaveis > 0) return { modo: 'conjunto', motivo: `${dispensaveis} PR(s) tem a producao toda coberta por nome em teste de PR posterior: uma lente de testes da pilha substitui as deles` }
  return { modo: 'paralelo', motivo: analise.precisaEmConjunto ? 'nenhum PR tem a producao toda coberta por nome: a lente da pilha nao substituiria nenhuma individual (paralelo, em lotes)' : 'os testes nao cruzam PRs: a lente de cada PR basta (paralelo, em lotes)' }
}

/** As linhas humanas da analise de uma fatia grande. */
export function linhasDaAnalise(fatia, analise, execucao, dispensaveis, recomendado) {
  const r = analise.resumo
  const ci = execucao.ciDoTopo
  const ciTxt = ci.verde === null ? `CI do topo #${execucao.topo}: nao consegui ler os checks (gh)` : ci.verde ? `CI do topo #${execucao.topo}: verde (${ci.total} check(s)) — checks aprovados; abrangência da suíte depende de evidência adicional` : `CI do topo #${execucao.topo}: ${ci.falhas.length} falha(s), ${ci.pendentes.length} pendente(s) de ${ci.total}${ci.total ? '' : ' (sem checks)'}`
  const ancTxt = execucao.todosAncestrais ? `os ${execucao.ancestrais.length} PR(s) de baixo sao ancestrais do topo` : `ancestralidade: ${execucao.ancestrais.filter(a => a.ancestral !== true).map(a => `#${a.pr} ${a.ancestral === false ? 'NAO e ancestral' : 'nao provada'}`).join(', ')}`
  return [
    `TESTES DA PILHA — ${fatia.id} (${fatia.prs.length} PRs, mais que o limiar): ${r.producao} arquivo(s) de producao · import ${r.import} · nome ${r.nome} · so pasta ${r.pasta} (indicio, nunca dispensa) · sem cobertura ${r.nenhuma} · indeterminado ${r.indeterminado}${r.removidos ? ` · ${r.removidos} removido(s) fora da conta` : ''}`,
    `  PRs que trazem testes: ${analise.prsComTestes.length ? analise.prsComTestes.map(p => `#${p.pr} (${p.testes})`).join(', ') : 'nenhum'} · testes lidos ${analise.testesLidos}${analise.testesIlegiveis.length ? ` · ${analise.testesIlegiveis.length} ILEGIVEL(is) (fail-closed: indeterminado)` : ''}${analise.naoResolvidos.total ? ` · ${analise.naoResolvidos.total} import(s) de alias nao resolvido(s)` : ''}`,
    `  precisaEmConjunto: ${analise.precisaEmConjunto ? 'sim' : 'nao'} — ${analise.motivo}`,
    `  execucao: ${ciTxt}; ${ancTxt}${execucao.suiteCobreAPilha ? '. A abrangência da suíte foi informada como verificada para este head; a lente julga se os testes BASTAM.' : '. Sem CI verde no topo e cadeia provada, nada aqui prova que os testes passam.'}`,
    `  PRs que perdem a lente de testes no modo conjunto: ${dispensaveis.length ? dispensaveis.map(n => `#${n}`).join(', ') : 'nenhum'}`,
    `  recomendacao: --testes ${recomendado.modo} (${recomendado.motivo}); a escolha e do usuario: --testes paralelo | serie | conjunto`,
  ]
}
