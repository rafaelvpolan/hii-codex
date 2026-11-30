// Classificação da revisão por PR adaptada para perfis Codex.

export const LIMITE_LEVE = 60
export const LIMITE_PESADA = 400
export const TETO_DE_LENTES = 4
export const FAIXAS = Object.freeze(['leve', 'media', 'pesada'])
export const ESPECIALISTAS = Object.freeze({ qualidade: 'Lattes', arquitetura: 'Lina', dados: 'Guarani', seguranca: 'Vital', testes: 'Chagas', manutenibilidade: 'Volpi' })

export const PALAVRAS_INEQUIVOCAS = Object.freeze([
  'bullmq', 'cron', 'crons', 'cronjob', 'cronjobs', 'mutex',
  'retry', 'retries', 'retentativa', 'retentativas', 'backoff',
  'concurrency', 'concurrent', 'race condition',
  'idempotencia', 'idempotente', 'idempotentes', 'idempotency', 'idempotent',
  'marca d agua', 'marcas d agua', 'watermark', 'watermarks',
])
export const PALAVRAS_AMBIGUAS = Object.freeze([
  'fila', 'filas', 'queue', 'queues', 'job', 'jobs', 'trava', 'travas', 'lock', 'locks', 'cache', 'caches',
  'transacao', 'transacoes', 'transacional', 'transaction', 'transactions', 'concorrencia', 'concorrente', 'concorrentes',
])
export const ARQUIVOS_DE_RISCO = Object.freeze(new Set([
  'queue', 'queues', 'processor', 'processors', 'scheduler', 'schedulers', 'cron', 'crons', 'lock', 'locks',
  'cache', 'caches', 'bullmq', 'mutex', 'watermark', 'watermarks',
]))

const CONTRATO = /(?:^|\/)(?:AGENTS(?:\.override)?\.md|\.?(?:codex|shared)\/contrato[^/]*\.md|\.codefox\.ya?ml|\.coderabbit\.ya?ml|CODEOWNERS)$/i
const LOCK = /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.lock|Gemfile\.lock|poetry\.lock|Pipfile\.lock|Cargo\.lock|go\.sum)$/
const ASSET = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|icns|bmp|woff2?|ttf|otf|eot|mp3|mp4|webm|mov|ogg|wav|pdf|zip|lottie)$/i
const TESTE = /(?:^|\/)(?:__tests__|__mocks__|__snapshots__|__fixtures__|tests?|specs?|e2e|cypress|playwright|fixtures|stories)\/|\.(?:test|spec|e2e|stories|story)\.[a-z0-9]+$|\.snap$|Test\.php$|_test\.(?:go|py)$|(?:^|\/)test_[^/]*\.py$/i
const DOC = /\.(?:md|mdx|markdown|txt|rst|adoc)$|(?:^|\/)(?:docs?|documentation)\/|(?:^|\/)(?:LICENSE|CHANGELOG|NOTICE)[^/]*$/i
const ESTILO = /\.(?:css|scss|sass|less|styl)$/i
const INFRA = /(?:^|\/)\.github\/(?:workflows|actions)\/|(?:^|\/)\.gitlab-ci\.ya?ml$|(?:^|\/)(?:Dockerfile[^/]*|docker-compose[^/]*\.ya?ml|Jenkinsfile|Makefile)$|\.tf(?:vars)?$|(?:^|\/)(?:terraform|infra|infrastructure|k8s|kubernetes|helm|charts|deploy|\.circleci)\/|(?:^|\/)(?:serverless|buildspec)\.ya?ml$|(?:^|\/)(?:vercel|netlify)\.(?:json|toml)$/i
const MANIFESTO = /(?:^|\/)(?:package\.json|composer\.json|requirements[^/]*\.txt|Pipfile|pyproject\.toml|go\.mod|Cargo\.toml|Gemfile)$/

export function categoriaDoArquivo(caminho) {
  const p = String(caminho ?? '').replace(/\\/g, '/')
  if (CONTRATO.test(p)) return 'contrato'
  if (LOCK.test(p)) return 'lock'
  if (ASSET.test(p)) return 'asset'
  if (TESTE.test(p)) return 'teste'
  if (DOC.test(p)) return 'doc'
  if (ESTILO.test(p)) return 'estilo'
  if (INFRA.test(p)) return 'infra'
  if (MANIFESTO.test(p)) return 'manifesto'
  return 'producao'
}

const DE_PRODUCAO = new Set(['producao', 'estilo', 'infra', 'manifesto'])
const COM_CODIGO = new Set(['producao'])

const EXTENSAO_DE_FRONT = /\.(?:tsx|jsx|vue|svelte|astro|css|scss|sass|less|styl|html?)$/i
const PASTA_DE_FRONT = /(?:^|\/)(?:components?|screens|layouts|widgets|styles|design-system|storybook)\//
const HOOK_DO_FRONT = /(?:^|\/)use[A-Z][^/]*\.[jt]s$/

export function arquivoDeFront(caminho) {
  const a = String(caminho ?? '')
  return EXTENSAO_DE_FRONT.test(a) || PASTA_DE_FRONT.test(a) || HOOK_DO_FRONT.test(a)
}

const SERVICO_NO_FRONT = /(?:^|\/)(?:pages\/api|app\/api|server|backend|functions|lambda)\/|(?:^|\/)(?:server|middleware|route)\.[cm]?[jt]s$/i
const SCRIPT = /\.[cm]?[jt]s$/i

export function utilitarioDePacoteDeFront(caminho) {
  const p = String(caminho ?? '').replace(/\\/g, '/')
  return /frontend/i.test(p.split('/')[0]) && p.includes('/') && SCRIPT.test(p) && !SERVICO_NO_FRONT.test(p)
}

export function tokensDoCaminho(caminho) {
  return String(caminho ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map(t => t.toLowerCase())
}

export function normalizar(texto) {
  return String(texto ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
const contem = (normalizado, termo) => ` ${normalizado} `.includes(` ${termo} `)

const FIM_DE_ORACAO = /[.,;:!?\n\r()[\]{}|—–]+/
const NEGADORES = new Map([['sem', 3], ['nem', 3], ['nenhum', 3], ['nenhuma', 3], ['nenhuns', 3], ['nenhumas', 3], ['zero', 3], ['without', 3], ['nao', 2]])
const DEPOIS_DE_NO = new Set(['new', 'more', 'longer', 'need', 'additional', 'extra', 'other'])
const CORTA_A_NEGACAO = new Set(['mas', 'porem', 'but', 'however', 'exceto', 'except', 'com', 'with', 'alem', 'tambem', 'also'])

function alcanceDoNegador(tokens, k) {
  const t = tokens[k]
  const seguinte = tokens[k + 1]
  if (t === 'no') return DEPOIS_DE_NO.has(seguinte) ? 3 : 0
  if (t === 'sem' && seguinte === 'duvida') return 0
  if (t === 'nao' && ['so', 'apenas', 'somente'].includes(seguinte)) return 0
  return NEGADORES.get(t) ?? 0
}

function negado(tokens, i) {
  for (let d = 1; d <= 3 && i - d >= 0; d++) {
    if (CORTA_A_NEGACAO.has(tokens[i - d])) return false
    if (alcanceDoNegador(tokens, i - d) >= d) return true
  }
  return false
}

function termoNaoNegado(texto, termos) {
  const oracoes = String(texto ?? '').split(FIM_DE_ORACAO).map(o => normalizar(o).split(' ').filter(Boolean)).filter(t => t.length)
  return termos.find(termo => {
    const partes = termo.split(' ')
    return oracoes.some(tokens => tokens.some((_, i) => partes.every((p, j) => tokens[i + j] === p) && !negado(tokens, i)))
  })
}

export function textoDoAutor(corpo) {
  return String(corpo ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\r?\n/)
    .filter(l => !/^ {0,3}#{1,6}(?:[ \t]|$)/.test(l))
    .join('\n')
}

export function linhasAdicionadas(diff) {
  const porArquivo = new Map()
  let atual = null
  for (const l of String(diff ?? '').split('\n')) {
    const cab = l.match(/^diff --git a\/.+? b\/(.+)$/)
    if (cab) { atual = cab[1]; if (!porArquivo.has(atual)) porArquivo.set(atual, []); continue }
    if (!atual || !l.startsWith('+') || l.startsWith('+++')) continue
    porArquivo.get(atual).push(l.slice(1))
  }
  return porArquivo
}

export function trechoQueExecuta(linha) {
  let l = String(linha ?? '')
  if (/^\s*(?:\/\/|\/\*|\*|#|<!--|--\s)/.test(l)) return ''
  l = l.replace(/\s\/\/.*$/, '')
  l = l.replace(/\b(?:className|class)\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\})/g, '')
  l = l.replace(/\b(?:describe|it|test|context|suite|specify)(?:\.\w+)*\s*\(\s*(['"`])(?:\\.|(?!\1).)*\1/g, '')
  return l
}

const BIBLIOTECA_DE_ICONES = String.raw`(?:lucide-react|@mui/icons-material|react-icons|@heroicons/[\w-]+|@phosphor-icons/[\w-]+|@tabler/icons(?:-react)?)(?:/[^'"\s]*)?`
const IMPORT_DE_ICONES = new RegExp(String.raw`\bimport\b[^;'"]*?\bfrom\s*(['"])${BIBLIOTECA_DE_ICONES}\1;?`, 'g')
const TAG_JSX = /(?<![\w$])<\/?[A-Z][\w.]*/g
const OPCAO_QUE_DESLIGA = /\b["']?(?:retry|retries)["']?\s*:\s*(?:false|0)(?=\s*(?:[,;})\]]|$))/g

export function trechosParaOGatilho(linhas) {
  const semIcones = (linhas ?? []).join('\n').replace(IMPORT_DE_ICONES, '')
  return semIcones.split('\n').map(trechoQueExecuta).filter(Boolean).map(l => l.replace(TAG_JSX, '<').replace(OPCAO_QUE_DESLIGA, ''))
}

const PATH_DE_PERSISTENCIA = new Set(['migration', 'migrations', 'migrate', 'schema', 'schemas', 'entity', 'entities', 'repository', 'repositories', 'dao', 'prisma', 'drizzle', 'typeorm', 'sequelize', 'knex', 'sql', 'database', 'seeder', 'seeders', 'outbox', 'inbox'])
const MODELO_DE_BACKEND = /(?:^|\/)models?\/[^/]+\.(?:php|rb|py|java|kt|cs|go)$/i
const EXTENSAO_DE_BANCO = /\.(?:sql|prisma)$/i
const CONTEUDO_DE_PERSISTENCIA = /@(?:Entity|Column|PrimaryGeneratedColumn|OneToMany|ManyToOne|OnEvent)\b|createQueryBuilder|getRepository|queryRunner|\bDB::|Schema::|\bknex\s*\(|\bprisma\.|\bdrizzle\b|\$queryRaw|\bSELECT\b[^;]{0,200}\bFROM\b|\bINSERT\s+INTO\b|\bUPDATE\b\s+\S+\s+\bSET\b|\bDELETE\s+FROM\b|\bALTER\s+TABLE\b|\bCREATE\s+(?:UNIQUE\s+)?(?:INDEX|TABLE)\b|\bEventEmitter\b|\beventBus\b|\bevent\s*\(\s*new\b|\.emit\s*\(|\.publish\s*\(/i

const PATH_DE_SEGURANCA = new Set(['auth', 'authn', 'authz', 'authentication', 'authorization', 'login', 'logout', 'signin', 'signup', 'session', 'sessions', 'jwt', 'password', 'passwords', 'senha', 'senhas', 'credential', 'credentials', 'secret', 'secrets', 'crypto', 'encrypt', 'decrypt', 'permission', 'permissions', 'permissao', 'permissoes', 'rbac', 'acl', 'guard', 'guards', 'mfa', 'otp', 'oauth', 'csrf', 'cors', 'sanitize', 'sanitizer', 'webhook', 'webhooks', 'signature', 'hmac', 'kms', 'pix', 'payment', 'payments', 'pagamento', 'pagamentos', 'billing'])
const CONTEUDO_DE_SEGURANCA = /\b(?:Authorization|Bearer|jwt|bcrypt|argon2|createHash|createHmac|createCipher(?:iv)?|randomBytes|timingSafeEqual|dangerouslySetInnerHTML|innerHTML|child_process|execSync|spawnSync|passwd|api[_-]?key|private[_-]?key|Set-Cookie|httpOnly|sameSite|csrf|sanitize|escapeHtml|UseGuards|isAdmin|hasPermission|accessToken|refreshToken|apiToken|csrfToken)\b|\beval\s*\(|\bpassword\b|\bsecret\b/i

const PATH_PUBLICO = new Set(['controller', 'controllers', 'route', 'routes', 'router', 'routers', 'resolver', 'resolvers', 'dto', 'dtos', 'endpoint', 'endpoints', 'openapi', 'swagger', 'handler', 'handlers', 'api'])
const EXTENSAO_PUBLICA = /\.(?:proto|graphql|gql)$/i

const VERSAO_DE_DEP = /^(?:[~^<>=v]*\d+(?:\.(?:\d+|x|\*))*(?:[-+][\w.]+)?|workspace:.*|latest|\*|file:.*|link:.*|npm:.*|git[+:].*|github:.*|https?:.*)$/
const DEP_ADICIONADA = /^\s*"(@?[\w./-]+)"\s*:\s*"([^"]*)"\s*,?\s*$/
const CHAVES_QUE_NAO_SAO_DEP = new Set(['version', 'name', 'main', 'module', 'types', 'typings', 'license', 'description', 'homepage', 'private', 'type'])

function ganhouDependencia(caminho, adicionadas) {
  if (/(?:^|\/)(?:package|composer)\.json$/.test(caminho)) {
    return adicionadas.some(l => { const m = l.match(DEP_ADICIONADA); return !!m && !CHAVES_QUE_NAO_SAO_DEP.has(m[1]) && VERSAO_DE_DEP.test(m[2]) })
  }
  return adicionadas.some(l => l.trim())
}

export function gatilhoDeRisco(e) {
  const producao = e.arquivos.filter(a => COM_CODIGO.has(a.categoria))
  const comContexto = !e.arquivos.length || e.arquivos.some(a => ['producao', 'infra', 'teste'].includes(a.categoria) && !arquivoDeFront(a.path) && !utilitarioDePacoteDeFront(a.path))
  const palavraEm = (texto, { escrito = false } = {}) => {
    const acha = termos => (escrito ? termoNaoNegado(texto, termos) : termos.find(p => contem(normalizar(texto), p)))
    return acha(PALAVRAS_INEQUIVOCAS) ?? (comContexto ? acha(PALAVRAS_AMBIGUAS) : undefined)
  }
  const motivos = []
  for (const [onde, texto] of [['no titulo', e.titulo], ['no corpo do PR', textoDoAutor(e.corpo)]]) {
    const p = palavraEm(texto, { escrito: true })
    if (p) motivos.push(`"${p}" ${onde}`)
  }
  for (const a of producao) {
    const achada = trechosParaOGatilho(e.adicionadas.get(a.path)).map(l => palavraEm(l)).find(Boolean)
    if (achada) motivos.push(`"${achada}" no diff de ${a.path}`)
    if (!arquivoDeFront(a.path)) {
      const token = tokensDoCaminho(a.path).find(t => ARQUIVOS_DE_RISCO.has(t))
      if (token) motivos.push(`arquivo ${a.path} (${token})`)
    }
  }
  const unicos = [...new Set(motivos)]
  return { ativo: unicos.length > 0, motivos: unicos }
}

export function sinalDePersistencia(e) {
  const motivos = []
  for (const a of e.arquivos.filter(x => COM_CODIGO.has(x.categoria))) {
    const token = tokensDoCaminho(a.path).find(t => PATH_DE_PERSISTENCIA.has(t))
    if (token || EXTENSAO_DE_BANCO.test(a.path) || MODELO_DE_BACKEND.test(a.path)) { motivos.push(`${a.path} (${token ?? 'banco'})`); continue }
    const casou = arquivoDeFront(a.path) ? undefined : (e.adicionadas.get(a.path) ?? []).map(trechoQueExecuta).find(l => l && CONTEUDO_DE_PERSISTENCIA.test(l))
    if (casou) motivos.push(`${a.path} (${casou.trim().slice(0, 50)})`)
  }
  return { ativo: motivos.length > 0, motivos: [...new Set(motivos)] }
}

export function sinalDeSeguranca(e) {
  const motivos = []
  for (const a of e.arquivos.filter(x => COM_CODIGO.has(x.categoria))) {
    const token = arquivoDeFront(a.path) ? undefined : tokensDoCaminho(a.path).find(t => PATH_DE_SEGURANCA.has(t))
    if (token) { motivos.push(`${a.path} (${token})`); continue }
    const casou = (e.adicionadas.get(a.path) ?? []).map(trechoQueExecuta).find(l => l && CONTEUDO_DE_SEGURANCA.test(l))
    if (casou) motivos.push(`${a.path} (${casou.trim().slice(0, 50)})`)
  }
  return { ativo: motivos.length > 0, motivos: [...new Set(motivos)] }
}

export function sinalDeSuperficiePublica(e) {
  const motivos = e.arquivos
    .filter(a => COM_CODIGO.has(a.categoria) && !arquivoDeFront(a.path))
    .filter(a => EXTENSAO_PUBLICA.test(a.path) || tokensDoCaminho(a.path).some(t => PATH_PUBLICO.has(t)))
    .map(a => a.path)
  return { ativo: motivos.length > 0, motivos }
}

export function modeloDaLente() {
  return 'padrao-cli-codex'
}

export function lentesDaFaixa(faixa, s) {
  const incerto = !!s.desconhecido
  let ids = []
  let motivoDoCorte = ''
  if (faixa === 'leve') {
    ids = s.producao ? ['qualidade'] : (s.teste ? ['testes'] : [])
  } else if (faixa === 'media') {
    const quer = [
      ['qualidade', s.producao],
      ['seguranca', s.depNova || s.infra],
      ['arquitetura', s.publico || s.diretorios >= 2 || s.linhasProducao > 150],
      ['testes', s.teste || s.producao],
    ].filter(([, sim]) => sim).map(([id]) => id)
    ids = quer.slice(0, 3)
    if (quer.length > 3) motivoDoCorte = 'cortada pelo teto da faixa media (3)'
  } else {
    const outras = [
      ['qualidade', true],
      ['seguranca', s.seguranca || incerto],
      ['arquitetura', true],
      ['testes', s.teste || s.producao],
    ].filter(([, sim]) => sim).map(([id]) => id)
    const comDados = s.persistencia || incerto
    const vagas = TETO_DE_LENTES - (comDados ? 1 : 0)
    ids = [...(comDados ? ['dados'] : []), ...outras.slice(0, vagas)]
    if (outras.length > vagas) motivoDoCorte = `cortada pelo teto de ${TETO_DE_LENTES} lentes`
  }
  const motivoDeFora = id => {
    if (ids.includes(id)) return null
    if (id === 'manutenibilidade') return 'so entra com config de manutenibilidade no repo (a sessao decide, dentro do teto)'
    if (id === 'dados' && !s.persistencia && !incerto) return 'o diff nao toca persistencia'
    if (id === 'seguranca' && !s.seguranca && !s.depNova && !s.infra && !incerto) return 'sem sinal de seguranca no diff'
    if (faixa === 'leve') return `faixa leve: ${ids.length ? `so a lente ${ids[0]}` : 'sem codigo para as lentes de modelo'}`
    if (id === 'arquitetura' && !motivoDoCorte) return 'sem superficie publica, sem mais de um diretorio e abaixo de 150 linhas'
    return motivoDoCorte || 'o diff nao pede esta lente'
  }
  return {
    lentes: ids.map(id => ({ id, especialista: ESPECIALISTAS[id], modelo: modeloDaLente(id, faixa, ids.length) })),
    foraDaRodada: Object.keys(ESPECIALISTAS).filter(id => !ids.includes(id)).map(id => ({ id, motivo: motivoDeFora(id) })),
    conjunto: faixa === 'pesada' ? true : faixa === 'media' ? ((s.producaoArquivos ?? 2) >= 2 ? 'condicional' : false) : false,
  }
}

const indiceDaFaixa = f => FAIXAS.indexOf(f)

function resultadoDaFaixa(faixa, motivos, sinais, extra = {}) {
  const l = lentesDaFaixa(faixa, sinais)
  return { faixa, motivos, lentes: l.lentes, foraDaRodada: l.foraDaRodada, conjunto: l.conjunto, sinais, ...extra }
}

export function classificar(e, o = {}) {
  const duvidas = []
  if (!e || typeof e !== 'object' || Array.isArray(e)) { duvidas.push('entrada do PR invalida'); e = {} }
  if (!Array.isArray(e.arquivos)) duvidas.push('lista de arquivos invalida')
  const recebidos = Array.isArray(e.arquivos) ? e.arquivos : []
  const validos = recebidos.filter(a => a && typeof a === 'object' && !Array.isArray(a) && typeof a.path === 'string' && a.path.trim() && !a.path.includes('\0'))
  if (validos.length !== recebidos.length) duvidas.push('arquivo com caminho invalido')
  if (new Set(validos.map(a => a.path)).size !== validos.length) duvidas.push('lista de arquivos duplicados')
  const arquivos = validos.map(a => ({ ...a, categoria: categoriaDoArquivo(a.path), linhas: (Number(a.additions) || 0) + (Number(a.deletions) || 0), semContagem: !Number.isSafeInteger(a.additions) || a.additions < 0 || !Number.isSafeInteger(a.deletions) || a.deletions < 0 }))
  const adicionadas = linhasAdicionadas(e.diff)
  if (!arquivos.length) duvidas.push('o PR nao trouxe lista de arquivos')
  if (e.esperados !== undefined) {
    if (!Number.isSafeInteger(e.esperados) || e.esperados < 0) duvidas.push('quantidade esperada de arquivos invalida')
    else if (arquivos.length < e.esperados) duvidas.push(`lista de arquivos incompleta (${arquivos.length} de ${e.esperados})`)
    else if (arquivos.length > e.esperados) duvidas.push(`lista de arquivos excede quantidade esperada (${arquivos.length} de ${e.esperados})`)
  }
  const producaoArquivos = arquivos.filter(a => DE_PRODUCAO.has(a.categoria))
  if (producaoArquivos.some(a => a.semContagem)) duvidas.push('contagem de linhas ausente em arquivo de producao')
  if (producaoArquivos.length && (typeof e.diff !== 'string' || !e.diff.trim())) duvidas.push(`diff indisponivel${e.motivoDoDiff ? ` (${e.motivoDoDiff})` : ''}`)
  const semDiffNoArquivo = producaoArquivos.filter(a => !adicionadas.has(a.path))
  if (semDiffNoArquivo.length && typeof e.diff === 'string' && e.diff.trim()) duvidas.push(`arquivos de producao ausentes do diff: ${semDiffNoArquivo.map(a => a.path).join(', ')}`)
  const linhasProducao = producaoArquivos.reduce((n, a) => n + a.linhas, 0)
  const ctx = { titulo: e.titulo, corpo: e.corpo, arquivos, adicionadas }
  const gatilho = gatilhoDeRisco(ctx)
  const persistencia = sinalDePersistencia(ctx)
  const seguranca = sinalDeSeguranca(ctx)
  const publico = sinalDeSuperficiePublica(ctx)
  const contrato = arquivos.filter(a => a.categoria === 'contrato').map(a => a.path)
  const infra = arquivos.some(a => a.categoria === 'infra')
  const depNova = arquivos.some(a => a.categoria === 'manifesto' && ganhouDependencia(a.path, adicionadas.get(a.path) ?? []))
  const sinais = {
    producao: producaoArquivos.length > 0, teste: arquivos.some(a => a.categoria === 'teste'), persistencia: persistencia.ativo, seguranca: seguranca.ativo,
    publico: publico.ativo, infra, depNova, linhasProducao, producaoArquivos: producaoArquivos.length,
    diretorios: new Set(producaoArquivos.map(a => a.path.split('/').slice(0, -1).slice(0, 3).join('/'))).size,
    desconhecido: duvidas.length > 0, gatilho: gatilho.ativo,
  }
  const renomeados = arquivos.filter(a => a.anterior).map(a => ({ de: a.anterior, para: a.path, linhas: a.linhas }))
  const base = { linhasProducao, arquivosDeCodigo: arquivos.filter(a => DE_PRODUCAO.has(a.categoria) || a.categoria === 'teste').map(a => a.path), ...(renomeados.length ? { renomeados } : {}), contagem: Object.fromEntries(['producao', 'estilo', 'infra', 'manifesto', 'teste', 'doc', 'lock', 'asset', 'contrato'].map(c => [c, arquivos.filter(a => a.categoria === c).length]).filter(([, n]) => n)) }
  const pesada = []
  if (o.cheio) pesada.push('--cheio: ritual inteiro em todos os PRs')
  for (const d of duvidas) pesada.push(`duvida, fail-closed: ${d}`)
  if (contrato.length) pesada.push(`o contrato exposto do clone foi tocado (${contrato.slice(0, 3).join(', ')})`)
  const semProducao = producaoArquivos.length === 0
  if (!semProducao) {
    if (gatilho.ativo) pesada.push(`gatilho de risco: ${gatilho.motivos.slice(0, 4).join('; ')}`)
    if (persistencia.ativo) pesada.push(`persistencia: ${persistencia.motivos.slice(0, 4).join('; ')}`)
    if (seguranca.ativo) pesada.push(`seguranca/auth: ${seguranca.motivos.slice(0, 4).join('; ')}`)
    if (linhasProducao > LIMITE_PESADA) pesada.push(`${linhasProducao} linhas de producao (> ${LIMITE_PESADA})`)
  }
  if (pesada.length) return resultadoDaFaixa('pesada', pesada, sinais, base)
  if (semProducao) {
    const so = [...new Set(arquivos.map(a => a.categoria))].join('/')
    return resultadoDaFaixa('leve', [`so ${so}: sem codigo de producao`], sinais, base)
  }
  const media = []
  if (linhasProducao > LIMITE_LEVE) media.push(`${linhasProducao} linhas de producao (> ${LIMITE_LEVE})`)
  if (publico.ativo) media.push(`superficie publica tocada: ${publico.motivos.slice(0, 3).join(', ')}`)
  if (infra) media.push('infraestrutura/CI tocada')
  if (depNova) media.push('dependencia nova no manifesto')
  if (media.length) return resultadoDaFaixa('media', media, sinais, base)
  return resultadoDaFaixa('leve', [`${linhasProducao} linhas de producao (<= ${LIMITE_LEVE}), sem gatilho de risco, persistencia nem seguranca`], sinais, base)
}

export function aplicarFaixa(resultado, pedida) {
  const p = String(pedida ?? '').trim().toLowerCase()
  if (!FAIXAS.includes(p)) return { ...resultado, aviso: `faixa "${pedida}" desconhecida: ignorada (${FAIXAS.join(' | ')})` }
  if (indiceDaFaixa(p) < indiceDaFaixa(resultado.faixa)) return { ...resultado, aviso: `a sessao nao desce a faixa: ${resultado.faixa} fica (pedido: ${p})` }
  if (p === resultado.faixa) return resultado
  return resultadoDaFaixa(p, [...resultado.motivos, `subida pela sessao: ${resultado.faixa} -> ${p}`], resultado.sinais, { linhasProducao: resultado.linhasProducao, arquivosDeCodigo: resultado.arquivosDeCodigo, ...(resultado.renomeados ? { renomeados: resultado.renomeados } : {}), contagem: resultado.contagem })
}

const FONTE_DE_CODIGO = /^(.+)\.(?:[cm]?[jt]sx?)$/
const ARQUIVO_DE_TESTE = /^(.+)\.(?:test|spec)\.(?:[cm]?[jt]sx?)$/
const nomeDe = caminho => String(caminho).split('/').at(-1)
const pacoteDe = caminho => (String(caminho).includes('/') ? String(caminho).split('/')[0] : '')

export function testeCasaPorNome(arquivo, teste) {
  const fonte = nomeDe(arquivo).match(FONTE_DE_CODIGO)
  const alvo = nomeDe(teste).match(ARQUIVO_DE_TESTE)
  return !!fonte && !!alvo && fonte[1] === alvo[1] && pacoteDe(arquivo) === pacoteDe(teste)
}

export function coberturaDeTestesNaPilha(pilha, { cheio = false } = {}) {
  const cobertura = new Map()
  if (cheio) return cobertura
  const temLenteDeTestes = p => p.triagem.lentes.some(l => l.id === 'testes')
  pilha.forEach((alvo, i) => {
    const t = alvo.triagem
    if (!['media', 'pesada'].includes(t.faixa) || !temLenteDeTestes(alvo) || t.sinais.teste || t.sinais.desconhecido) return
    const producao = alvo.arquivos.filter(a => a.status !== 'removed').map(a => a.path).filter(c => categoriaDoArquivo(c) === 'producao')
    if (!producao.length) return
    const posteriores = pilha.slice(i + 1).filter(temLenteDeTestes)
    const mapa = []
    for (const arquivo of producao) {
      let achado = null
      for (const p of posteriores) {
        const teste = p.arquivos.filter(a => a.status !== 'removed').map(a => a.path).find(c => categoriaDoArquivo(c) === 'teste' && testeCasaPorNome(arquivo, c))
        if (teste) { achado = { arquivo, teste, pr: p.pr }; break }
      }
      if (!achado) return
      mapa.push(achado)
    }
    cobertura.set(alvo.pr, mapa)
  })
  return cobertura
}

export const prsDoMapa = mapa => [...new Set(mapa.map(m => m.pr))]

export function semLenteDeTestes(triagem, mapa, { emConjunto } = {}) {
  const prs = prsDoMapa(mapa).map(n => `#${n}`).join(', ')
  const lente = emConjunto ? `#${emConjunto}:testes-pilha` : null
  const motivo = lente
    ? `avaliados em conjunto na lente ${lente} — os testes vem em ${prs} da mesma pilha (cobertura por import ou nome: prova que o teste existe e toca o arquivo, nao que basta; o conjunto do PR confere o mapa)`
    : `cobertos pelo ${prs} da mesma pilha — conferir la (casado por nome: prova que o teste existe, nao que basta; o conjunto confere o mapa)`
  const fora = Object.keys(ESPECIALISTAS).filter(id => id === 'testes' || triagem.foraDaRodada.some(f => f.id === id)).map(id => (id === 'testes' ? { id, motivo } : triagem.foraDaRodada.find(f => f.id === id)))
  return {
    ...triagem, lentes: triagem.lentes.filter(l => l.id !== 'testes'), foraDaRodada: fora, testesCobertos: mapa.map(m => ({ ...m })),
    ...(lente ? { testesEmConjunto: { lente, topo: emConjunto, frase: `testes: avaliados em conjunto na lente ${lente}` } } : {}),
  }
}

export function linhaDaTriagem(pr, r) {
  const lentes = r.lentes.length ? r.lentes.map(l => `${l.id} (${l.especialista}, ${l.modelo})`).join(' · ') : 'nenhuma lente de modelo (valem o deterministico, o contrato e a tabela "resolve?" feita pela sessao)'
  const conjunto = r.conjunto === true ? 'conjunto: sim' : r.conjunto === 'condicional' ? 'conjunto: so com mais de um grupo por dependencia' : 'conjunto: nao'
  const cobertos = r.testesEmConjunto ? ` · ${r.testesEmConjunto.frase}` : r.testesCobertos?.length ? ` · testes: cobertos pelo ${prsDoMapa(r.testesCobertos).map(n => `#${n}`).join(', ')} da mesma pilha — conferir la` : ''
  return `TRIAGEM #${pr}: ${r.faixa.toUpperCase()} — ${lentes} · ${conjunto} · ${r.linhasProducao} linha(s) de producao · ${r.motivos.slice(0, 3).join('; ')}${cobertos}`
}

export function contarAgentes(prs) {
  let lentes = 0
  let conjuntos = 0
  for (const p of prs) {
    lentes += (p.lentes ?? []).length
    if (p.conjunto) conjuntos++
  }
  return { total: lentes + conjuntos, lentes, conjuntos, modelo: 'padrao-cli-codex' }
}
