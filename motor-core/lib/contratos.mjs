import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { contemTrecho } from './texto.mjs';
export const CLASSE_DO_CONTRATO = 'c-contrato-consumidor';
export const CAMPOS_DO_CONTRATO = Object.freeze(['consumidor', 'arquivos', 'campos', 'teste']);
export const CAMPOS_DO_CAMPO = Object.freeze(['nome', 'unidade', 'formato', 'significado']);
const preenchido = v => typeof v === 'string' && v.trim().length > 0;
const valorExato = v => preenchido(v) || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v));
const comoLiteral = v => typeof v === 'string' ? `'${v}'` : String(v);
const caminhoRelativo = v => preenchido(v) && !/^[/\\]|^[a-z]:/i.test(v) && !String(v).split(/[/\\]/).includes('..');
export function problemaDosContratos(plano) {
    if (plano?.contratos !== undefined) {
        if (!Array.isArray(plano.contratos))
            return { campo: 'contratos', mensagem: 'lista de { consumidor, arquivos, campos, teste }' };
        for (const [i, c] of plano.contratos.entries()) {
            if (!c || typeof c !== 'object')
                return { campo: `contratos[${i}]`, mensagem: 'item precisa ser objeto' };
            if (!preenchido(c.consumidor))
                return { campo: `contratos[${i}].consumidor`, mensagem: 'quem le a saida (o pacote e o tipo ou componente consumidor)' };
            if (!Array.isArray(c.arquivos) || !c.arquivos.length || !c.arquivos.every(referenciaDoConsumidor))
                return { campo: `contratos[${i}].arquivos`, mensagem: `os arquivos do consumidor (o tipo e o componente que leem a saida): caminho relativo a raiz do repo; fora da arvore, o caminho no checkout irmao do mesmo repositorio ("../checkout-irmao/<caminho>") ou "${PREFIXO_DO_REF}<branch-ou-sha>:<caminho>"` };
            if (!Array.isArray(c.campos) || !c.campos.length)
                return { campo: `contratos[${i}].campos`, mensagem: 'lista de { nome, unidade, formato, significado } — o mapeamento de cada campo que o consumidor le' };
            for (const [j, f] of c.campos.entries()) {
                if (!f || typeof f !== 'object')
                    return { campo: `contratos[${i}].campos[${j}]`, mensagem: 'item precisa ser objeto' };
                for (const k of CAMPOS_DO_CAMPO) {
                    if (!preenchido(f[k]))
                        return { campo: `contratos[${i}].campos[${j}].${k}`, mensagem: k === 'unidade' ? 'obrigatorio ("dias", "R$", "pontos"; sem unidade: "nenhuma")' : 'obrigatorio' };
                }
                if (f.valores !== undefined && !(Array.isArray(f.valores) && f.valores.length && f.valores.every(valorExato))) {
                    return { campo: `contratos[${i}].campos[${j}].valores`, mensagem: 'lista dos valores exatos que o consumidor espera (as chaves do enum, por exemplo; booleano e numero sem aspas: true, 30)' };
                }
            }
            if (!preenchido(c.teste))
                return { campo: `contratos[${i}].teste`, mensagem: 'o nome do teste que fixa os nomes e o formato da saida (o Provar o escreve)' };
        }
    }
    if (plano?.semContratos !== undefined && !preenchido(plano.semContratos))
        return { campo: 'semContratos', mensagem: 'justifique' };
    return null;
}
export const PREFIXO_DO_REF = 'ref:';
const REF_DO_CONSUMIDOR = /^ref:([^:\s]+):(\S.*)$/;
function referenciaDoConsumidor(v) {
    if (!preenchido(v))
        return false;
    if (String(v).startsWith(PREFIXO_DO_REF))
        return REF_DO_CONSUMIDOR.test(String(v));
    return true;
}
const foraDaArvore = a => isAbsolute(a) || a.split(/[/\\]/)[0] === '..';
function git(cwd, args) {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 20000, maxBuffer: 16 * 1024 * 1024 });
    return r.status === 0 ? r.stdout : null;
}
export function origemComparavel(url) {
    return String(url ?? '').trim().toLowerCase()
        .replace(/^[a-z+]+:\/\//, '').replace(/^[^@/]+@/, '').replace(/:(?!\d)/, '/').replace(/\.git$/, '').replace(/\/+$/, '');
}
function checkoutDe(dir) {
    const topo = git(dir, ['rev-parse', '--show-toplevel'])?.trim();
    if (!topo)
        return null;
    return { topo, origin: git(topo, ['remote', 'get-url', 'origin'])?.trim() ?? '' };
}
const originDe = raiz => git(raiz, ['remote', 'get-url', 'origin'])?.trim() ?? '';
const hashCurto = texto => createHash('sha256').update(texto).digest('hex').slice(0, 12);
export function lerConsumidor(raiz, declarado, fixado = null) {
    const a = String(declarado ?? '');
    const ref = a.match(REF_DO_CONSUMIDOR);
    if (a.startsWith(PREFIXO_DO_REF)) {
        if (!ref)
            return { ok: false, erro: `${a}: formato ${PREFIXO_DO_REF}<branch-ou-sha>:<caminho>` };
        const [, nome, bruto] = ref;
        const caminho = bruto.replace(/^\/+/, '');
        const sha = fixado?.sha || git(raiz, ['rev-parse', '--verify', '--quiet', `${nome}^{commit}`])?.trim();
        if (!sha)
            return { ok: false, erro: `${a}: o ref ${nome} nao existe neste repositorio (git rev-parse)` };
        const texto = git(raiz, ['show', `${sha}:${caminho}`]);
        if (texto === null)
            return { ok: false, erro: `${a}: ${caminho} nao existe em ${nome} (${sha.slice(0, 12)})` };
        return { ok: true, texto, origem: { tipo: 'ref', ref: nome, sha, caminho, hash: hashCurto(texto) } };
    }
    if (!foraDaArvore(a)) {
        if (!caminhoRelativo(a))
            return { ok: false, erro: `${a}: caminho invalido` };
        let texto = null;
        try {
            const baseReal = realpathSync(raiz);
            const caminhoReal = realpathSync(join(baseReal, a));
            const rel = relative(baseReal, caminhoReal);
            if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`))
                return { ok: false, erro: `${a}: consumidor local aponta para fora da arvore` };
            texto = readFileSync(caminhoReal, 'utf8');
        }
        catch { }
        if (texto === null)
            return { ok: false, erro: `${a} nao existe na arvore — o contrato aponta o arquivo que o consumidor ja tem (o tipo, o componente). Fora da arvore: o caminho no checkout irmao do mesmo repositorio ("../<clone>/${a}") ou "${PREFIXO_DO_REF}<branch-ou-sha>:${a}"` };
        return { ok: true, texto, origem: { tipo: 'arvore', caminho: a, hash: hashCurto(texto) } };
    }
    const abs = resolve(raiz, a);
    let ehArquivo = false;
    try {
        ehArquivo = statSync(abs).isFile();
    }
    catch { }
    if (!ehArquivo)
        return { ok: false, erro: `${a} nao existe (${abs})` };
    const fora = checkoutDe(dirname(abs));
    if (!fora)
        return { ok: false, erro: `${a}: ${abs} nao esta num checkout do git — o consumidor fora da arvore tem de estar noutro checkout do mesmo repositorio` };
    const daqui = originDe(raiz);
    if (!daqui)
        return { ok: false, erro: `${a}: este repositorio nao tem origin — sem ele nao provo que ${fora.topo} e o mesmo repositorio; use ${PREFIXO_DO_REF}<branch-ou-sha>:<caminho>` };
    if (!fora.origin || origemComparavel(fora.origin) !== origemComparavel(daqui))
        return { ok: false, erro: `${a}: ${fora.topo} e outro repositorio (origin ${fora.origin || 'nenhum'}; este: ${daqui})` };
    const texto = readFileSync(abs, 'utf8');
    return { ok: true, texto, origem: { tipo: 'checkout', checkout: fora.topo, caminho: relative(fora.topo, abs), origin: fora.origin, head: git(fora.topo, ['rev-parse', 'HEAD'])?.trim() ?? '', hash: hashCurto(texto) } };
}
export function resolverArquivosDoConsumidor(plano, raiz) {
    const origens = {};
    for (const [i, c] of (Array.isArray(plano?.contratos) ? plano.contratos : []).entries()) {
        for (const a of c?.arquivos ?? []) {
            const lido = lerConsumidor(raiz, a);
            if (!lido.ok)
                return { problema: { campo: `contratos[${i}].arquivos`, mensagem: lido.erro }, origens };
            origens[a] = lido.origem;
        }
    }
    return { problema: null, origens };
}
export function problemaDosArquivosDoConsumidor(plano, raiz) {
    return resolverArquivosDoConsumidor(plano, raiz).problema;
}
export function checkoutsExtras(raiz, valor = process.env.MOTOR_CONSUMIDOR_EXTRA ?? '') {
    const usados = [];
    const recusados = [];
    if (!raiz)
        return { usados, recusados };
    const daqui = originDe(raiz);
    for (const declarado of String(valor).split(',').map(s => s.trim()).filter(Boolean)) {
        const dir = resolve(raiz, declarado);
        if (!existsSync(dir)) {
            recusados.push({ declarado, motivo: `${dir} nao existe` });
            continue;
        }
        const fora = checkoutDe(dir);
        if (!fora) {
            recusados.push({ declarado, motivo: `${dir} nao e checkout do git` });
            continue;
        }
        if (fora.topo === resolve(raiz)) {
            recusados.push({ declarado, motivo: 'e este mesmo checkout' });
            continue;
        }
        if (!daqui) {
            recusados.push({ declarado, motivo: 'este repositorio nao tem origin para comparar' });
            continue;
        }
        if (!fora.origin || origemComparavel(fora.origin) !== origemComparavel(daqui)) {
            recusados.push({ declarado, motivo: `outro repositorio (origin ${fora.origin || 'nenhum'}; este: ${daqui})` });
            continue;
        }
        usados.push({ declarado, topo: fora.topo, origin: fora.origin });
    }
    return { usados, recusados };
}
export const TERMOS_DE_CONTRATO = Object.freeze(['dto', 'dtos', 'card', 'cards', 'tela', 'telas', 'componente', 'componentes', 'consumidor', 'consumidores']);
const CONTRATO_DE = /\bcontratos? d[oa]s? (?:consumidor|consumidores|front|frontend|tela|card|componente|rota|api|resposta|evento)\b/;
const TIPO_CITADO = /\btipos? `?[A-Z][A-Za-z0-9]+/;
const NOME_DE_CONTRATO = /\b[A-Z][A-Za-z0-9]*(?:Dto|DTO|Props|Response|Payload|Event)\b/;
const CARD_DE_TAREFA = /\bcards?\s*#?\d+\b/gi;
const DTO_SOLTO = new Set(['dto', 'dtos']);
const DTO_DE_SAIDA = /\bdtos? (?:d[aoe]s? )?(?:resposta|respostas|saida|retorno|response)\b/;
const TERMO_DE_FRONT = /^"(?:card|cards|tela|telas|componente|componentes)" no texto$/;
const SUPERFICIE_DE_CONTRATO = /\.d\.ts$|\.dtos?\.|(?:^|\/)(?:dtos?|types?|contracts?|contratos?|schemas?|api|routes?|controllers?|endpoints?|events?)(?:\/|\.|-)|[.-](?:controller|resolver|gateway|types?|schema|contract|routes?|api)\.[cm]?[jt]sx?$|(?:Controller|Dto|DTO|Types|Contract|Schema|Routes?)\.[cm]?[jt]sx?$/;
const FRONT_SEM_SUPERFICIE = /\.(?:css|scss|sass|less|styl)$|\.module\.[cm]?[jt]sx?$|\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\/|\.stories\.[cm]?[jt]sx?$|(?:^|\/)hooks?\/|(?:^|\/)use[A-Z][^/]*\.[cm]?[jt]sx?$/;
export const ehFrontSemSuperficie = arquivo => FRONT_SEM_SUPERFICIE.test(String(arquivo));
export const temSuperficieDeContrato = arquivo => SUPERFICIE_DE_CONTRATO.test(String(arquivo));
export function gatilhoTextualDeContrato(textos) {
    const motivos = [];
    const soltos = [];
    const semDto = [];
    const saidasExplicitas = [];
    for (const t of textos.filter(Boolean)) {
        const s = String(t).replace(CARD_DE_TAREFA, ' ');
        const termo = TERMOS_DE_CONTRATO.find(p => contemTrecho(s, p));
        if (termo) {
            motivos.push(`"${termo}" no texto`);
            soltos.push(`"${termo}" no texto`);
        }
        const normal = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        if (DTO_SOLTO.has(termo) && DTO_DE_SAIDA.test(normal))
            saidasExplicitas.push(`"${termo}" no texto`);
        const termoSemDto = DTO_SOLTO.has(termo) && !DTO_DE_SAIDA.test(normal) ? TERMOS_DE_CONTRATO.find(p => !DTO_SOLTO.has(p) && contemTrecho(s, p)) : termo;
        if (termoSemDto) {
            semDto.push(`"${termoSemDto}" no texto`);
            soltos.push(`"${termoSemDto}" no texto`);
        }
        const de = normal.match(CONTRATO_DE);
        if (de) {
            motivos.push(`"${de[0]}" no texto`);
            semDto.push(`"${de[0]}" no texto`);
        }
        const tipo = s.match(TIPO_CITADO);
        if (tipo) {
            motivos.push(`"${tipo[0].replace(/`/g, '')}" no texto`);
            semDto.push(`"${tipo[0].replace(/`/g, '')}" no texto`);
        }
        const nome = s.match(NOME_DE_CONTRATO);
        if (nome) {
            motivos.push(`tipo de fronteira "${nome[0]}" no texto`);
            semDto.push(`tipo de fronteira "${nome[0]}" no texto`);
        }
    }
    const unicos = [...new Set(motivos)];
    const fortes = [...new Set([...unicos.filter(m => !soltos.includes(m)), ...saidasExplicitas])];
    return { ativo: unicos.length > 0, motivos: unicos, fortes, semDto: [...new Set(semDto)] };
}
export function soTocaArquivoExistenteNumPacote(raiz, previstos, produtores) {
    const arquivos = previstos.filter(Boolean);
    if (!raiz || !arquivos.length || produtores.length !== 1)
        return false;
    return arquivos.every(a => existsSync(join(raiz, a)));
}
const CAMEL = /\b[a-z][a-z0-9]*(?:[A-Z][a-z0-9]+)+\b/g;
const PASCAL = /\b[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+\b/g;
const COMUNS = new Set([
    'toString', 'valueOf', 'forEach', 'toFixed', 'toLowerCase', 'toUpperCase', 'getTime', 'setTimeout', 'setInterval', 'toEqual', 'toBe', 'toMatch',
    'toThrow', 'beforeEach', 'afterEach', 'beforeAll', 'afterAll', 'useEffect', 'useState', 'useMemo', 'useCallback', 'useRef', 'createdAt', 'updatedAt',
    'deletedAt', 'findOne', 'findMany', 'findAll', 'findById', 'getById', 'userId', 'companyId', 'tenantId', 'merchantId', 'barberId', 'isValid', 'isEmpty',
    'JavaScript', 'TypeScript', 'GitHub', 'NodeJs', 'ReactDom', 'PostgreSql', 'MySql', 'readFileSync', 'writeFileSync', 'existsSync', 'localStorage',
    'clearTimeout', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask', 'structuredClone', 'parseInt', 'parseFloat',
    'encodeURIComponent', 'decodeURIComponent', 'sessionStorage', 'innerHTML', 'innerText', 'textContent', 'className', 'addEventListener',
    'removeEventListener', 'preventDefault', 'stopPropagation', 'querySelector', 'querySelectorAll', 'getElementById', 'useContext', 'useReducer',
    'useLayoutEffect', 'useNavigate', 'useParams', 'useLocation', 'useQuery', 'useMutation', 'useDispatch', 'useSelector',
    'ReturnType', 'Partial', 'Required', 'Readonly', 'Record', 'NonNullable', 'Parameters', 'InstanceType', 'Awaited', 'ConstructorParameters',
    'ThisType', 'PropsWithChildren', 'ReactNode', 'ReactElement', 'SetStateAction', 'MutableRefObject', 'RefObject', 'ChangeEvent', 'MouseEvent',
    'KeyboardEvent', 'FormEvent', 'FocusEvent', 'EventTarget', 'AbortController', 'AbortSignal', 'URLSearchParams', 'FormData', 'WeakMap', 'WeakSet',
    'HTMLElement', 'HTMLInputElement', 'HTMLDivElement', 'HTMLButtonElement', 'HTMLFormElement', 'HTMLSelectElement', 'HTMLTextAreaElement',
    'defineProperty', 'defineProperties', 'getOwnPropertyNames', 'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'hasOwnProperty',
    'fromEntries', 'isArray', 'findIndex', 'findLast', 'findLastIndex', 'flatMap', 'indexOf', 'lastIndexOf', 'startsWith', 'endsWith', 'padStart',
    'padEnd', 'trimStart', 'trimEnd', 'replaceAll', 'localeCompare', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'toISOString',
    'toJSON', 'allSettled', 'isInteger', 'isFinite', 'isNaN', 'MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'EventSource',
    'WebSocket', 'BroadcastChannel', 'visibilityState', 'readyState', 'activeElement', 'documentElement', 'createElement',
    'appendChild', 'removeChild', 'insertBefore', 'replaceChild', 'cloneNode', 'getAttribute', 'setAttribute', 'removeAttribute', 'hasAttribute',
    'classList', 'scrollTo', 'scrollIntoView', 'scrollTop', 'scrollHeight', 'clientHeight', 'clientWidth', 'innerWidth', 'innerHeight',
    'matchMedia', 'getComputedStyle', 'getBoundingClientRect', 'dispatchEvent', 'CustomEvent', 'userAgent', 'onLine', 'writeText', 'readText',
    'sendBeacon', 'getItem', 'setItem', 'removeItem', 'pushState', 'replaceState',
    'writeHead', 'setHeader', 'getHeader', 'removeHeader', 'flushHeaders', 'headersSent', 'statusCode', 'statusMessage', 'ServerResponse',
    'IncomingMessage', 'OnModuleInit', 'OnModuleDestroy', 'OnApplicationBootstrap', 'OnApplicationShutdown', 'BeforeApplicationShutdown',
]);
const GLOBAL_DO_RUNTIME = /\b(?:Object|Array|Promise|JSON|Math|Reflect|Number|String|Symbol|Date|Intl|Atomics|document|window|navigator|globalThis|self|console|process|Buffer|location|history|performance|crypto|screen)\.([A-Za-z_$][\w$]*)/g;
const partes = id => id.split(/(?=[A-Z])/).length;
const VERBO_DE_FUNCAO = /^(?:add|sub|get|set|is|has|to|format|find|create|update|delete|remove|assert|parse|order|inner|left|right|group|start|end|last|first|use|handle|on|fetch|load|save|build|make|compute|calc|validate|render|map|filter|reduce|sort|with|from|apply)(?=[A-Z])/;
export function identificadoresDeSaida(textos) {
    const ids = new Set();
    const doRuntime = new Set();
    for (const t of textos.filter(Boolean)) {
        for (const m of String(t).matchAll(CAMEL))
            if (!VERBO_DE_FUNCAO.test(m[0]))
                ids.add(m[0]);
        for (const m of String(t).matchAll(PASCAL))
            ids.add(m[0]);
        for (const m of String(t).matchAll(GLOBAL_DO_RUNTIME))
            doRuntime.add(m[1]);
    }
    return [...ids].filter(id => id.length >= 6 && !COMUNS.has(id) && !doRuntime.has(id)).slice(0, 30);
}
const MANIFESTOS = ['package.json', 'composer.json', 'go.mod', 'pyproject.toml', 'Cargo.toml', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'Gemfile', 'deno.json'];
const CODIGO = /\.(?:ts|tsx|js|jsx|mjs|cjs|vue|svelte|php|py|go|rs|rb|java|kt|swift|dart)$/i;
export function pacoteDe(raiz, arquivo) {
    let dir = dirname(String(arquivo));
    for (;;) {
        const rel = dir === '.' ? '' : dir;
        if (MANIFESTOS.some(m => existsSync(join(raiz, rel, m))))
            return rel;
        if (!rel)
            return '';
        dir = dirname(dir);
    }
}
const ehTesteDoConsumidor = a => /(?:^|\/)(?:__tests__|tests?)\/|\.(?:test|spec)\.[a-z]+$/.test(a);
const IMPORT_NOMEADO = /\bimport\s+(?:type\s+)?([^;'"]*?)\s+from\s*(['"])([^'"]+)\2/g;
const DEPENDENCIAS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const nomeDoPacote = esp => esp.startsWith('@') ? esp.split('/').slice(0, 2).join('/') : esp.split('/')[0];
function dependenciasDe(raiz, dir) {
    try {
        const pj = JSON.parse(readFileSync(join(raiz, dir, 'package.json'), 'utf8'));
        return DEPENDENCIAS.flatMap(k => Object.keys(pj?.[k] ?? {}));
    }
    catch {
        return [];
    }
}
function especificadorExterno(raiz, pacote, esp) {
    if (esp.startsWith('.') || esp.startsWith('/'))
        return false;
    if (esp.startsWith('node:') || builtinModules.includes(esp.split('/')[0]))
        return true;
    const nome = nomeDoPacote(esp);
    if ([...dependenciasDe(raiz, pacote), ...dependenciasDe(raiz, '')].includes(nome))
        return true;
    return existsSync(join(raiz, pacote, 'node_modules', nome)) || existsSync(join(raiz, 'node_modules', nome));
}
export function importadosDeFora(raiz, pacote, texto) {
    const nomes = new Set();
    for (const m of String(texto).matchAll(IMPORT_NOMEADO)) {
        if (!especificadorExterno(raiz, pacote, m[3]))
            continue;
        for (const n of m[1].replace(/[{}*,]/g, ' ').split(/\s+/))
            if (/^[A-Za-z_$][\w$]*$/.test(n) && n !== 'as' && n !== 'type')
                nomes.add(n);
    }
    return nomes;
}
const nomeDosTipos = dep => (dep.startsWith('@') ? dep.slice(1).replace('/', '__') : dep);
const ESPECIFICADOR = /\bfrom\s*(['"])([^'"]+)\1|\b(?:require|import)\(\s*(['"])([^'"]+)\3\s*\)/g;
export function bibliotecasImportadas(texto) {
    const nomes = new Set();
    for (const m of String(texto).matchAll(ESPECIFICADOR)) {
        const esp = m[2] ?? m[4];
        if (esp.startsWith('.') || esp.startsWith('/') || esp.startsWith('node:') || builtinModules.includes(esp.split('/')[0]))
            continue;
        nomes.add(nomeDoPacote(esp));
    }
    return nomes;
}
export function bibliotecasDaEntrega(raiz, previstos, produtores, textos) {
    const nomes = new Set();
    for (const a of previstos.filter(Boolean)) {
        try {
            for (const n of bibliotecasImportadas(readFileSync(join(raiz, a), 'utf8')))
                nomes.add(n);
        }
        catch { }
    }
    const texto = textos.filter(Boolean).map(String).join('\n');
    for (const dep of new Set([...produtores, ''].flatMap(p => dependenciasDe(raiz, p)))) {
        if (new RegExp(`(?<![\\w@/.-])${escapar(dep)}(?![\\w/-])`).test(texto))
            nomes.add(dep);
    }
    return nomes;
}
function idsNaBiblioteca(dir, ids) {
    const r = spawnSync('grep', ['-r', '-o', '-h', '-w', '-F', '--exclude-dir=node_modules',
        ...['*.js', '*.cjs', '*.mjs', '*.d.ts', '*.d.mts', '*.d.cts'].map(g => `--include=${g}`), ...ids.flatMap(i => ['-e', i]), dir], { encoding: 'utf8', timeout: 20000, maxBuffer: 16 * 1024 * 1024 });
    if (r.status !== 0)
        return new Set();
    return new Set(String(r.stdout ?? '').split('\n').map(l => l.trim()).filter(l => ids.includes(l)));
}
export function declaradosPorBiblioteca(ids, bibliotecas, ondes, cache = new Map()) {
    const achados = new Set();
    if (!ids.length)
        return achados;
    for (const nome of new Set(bibliotecas)) {
        const dirs = [...new Set(ondes.flatMap(o => [join(o, nome), join(o, '@types', nomeDosTipos(nome))]))].filter(d => existsSync(d));
        for (const d of dirs) {
            if (!cache.has(d))
                cache.set(d, idsNaBiblioteca(d, ids));
            for (const i of cache.get(d) ?? [])
                achados.add(i);
        }
    }
    return achados;
}
export function declaradosForaDosProdutores(raiz, ids, produtores, previstos = []) {
    const fora = new Set();
    if (!raiz || !ids.length)
        return fora;
    const alternativas = ids.map(escapar).join('|');
    const rx = `(^|[^A-Za-z0-9_$])(class|function|enum|export[[:space:]]+(default[[:space:]]+)?(declare[[:space:]]+)?(const|let|var))[[:space:]]+(${alternativas})([^A-Za-z0-9_$]|$)`;
    const saida = git(raiz, ['grep', '-n', '-I', '-E', '-e', rx]) ?? '';
    const deProdutor = new Set();
    const deFora = new Set();
    const naEntrega = new Set();
    const escritos = new Set(previstos.filter(Boolean).map(a => String(a).replace(/^\.\//, '')));
    const casa = new RegExp(`(?:^|[^A-Za-z0-9_$])(?:class|function|enum|export\\s+(?:default\\s+)?(?:declare\\s+)?(?:const|let|var))\\s+(${alternativas})(?![A-Za-z0-9_$])`);
    for (const linha of saida.split('\n').filter(Boolean)) {
        const [arquivo, , ...resto] = linha.split(':');
        if (!CODIGO.test(arquivo) || /(?:^|\/)node_modules\//.test(arquivo))
            continue;
        const id = resto.join(':').match(casa)?.[1];
        if (!id)
            continue;
        (produtores.includes(pacoteDe(raiz, arquivo)) ? deProdutor : deFora).add(id);
        if (escritoPelaEntrega(escritos, arquivo))
            naEntrega.add(id);
    }
    for (const id of deFora)
        if (!deProdutor.has(id))
            fora.add(id);
    if (!escritos.size)
        return fora;
    for (const m of membrosDoProdutor(raiz, ids, produtores)) {
        ;
        (escritoPelaEntrega(escritos, m.arquivo) ? naEntrega : deProdutor).add(m.id);
    }
    for (const id of deProdutor)
        if (!naEntrega.has(id))
            fora.add(id);
    return fora;
}
export function camposDeEntradaDoProdutor(raiz, ids, produtores) {
    const entrada = new Set();
    if (!raiz || !ids.length || !produtores.length)
        return entrada;
    const onde = produtores.map(p => p || '.');
    const arquivos = (git(raiz, ['grep', '-l', '-I', '-E', '-e', 'class-validator|class-transformer', '--', ...onde]) ?? '').split('\n').map(l => l.trim()).filter(l => CODIGO_COM_TIPO.test(l) && !/(?:^|\/)node_modules\//.test(l)).slice(0, 400);
    if (!arquivos.length)
        return entrada;
    for (const arquivo of arquivos) {
        let texto = '';
        try {
            texto = readFileSync(join(raiz, arquivo), 'utf8');
        }
        catch {
            continue;
        }
        for (const id of ids) {
            if (entrada.has(id))
                continue;
            const rx = new RegExp(`@[A-Za-z]\\w*\\([^)]*\\)\\s*(?:@[A-Za-z]\\w*\\([^)]*\\)\\s*)*(?:(?:public|private|protected|readonly)\\s+)*${escapar(id)}\\s*[?!]?\\s*:`);
            if (rx.test(texto))
                entrada.add(id);
        }
    }
    return entrada;
}
const escritoPelaEntrega = (escritos, arquivo) => escritos.has(arquivo) || [...escritos].some(e => e.endsWith('/') && arquivo.startsWith(e));
const MEMBRO_DECLARADO = '^[[:space:]]*((readonly|public|private|protected|static|declare|abstract|override)[[:space:]]+)*';
const ABRE_O_TIPO = /(?:\binterface\s+[A-Za-z_$][\w$]*(?:<[^{}]*>)?(?:\s+extends\s+[^{};]+)?|\bclass\s+[A-Za-z_$][\w$]*(?:<[^{}]*>)?(?:\s+(?:extends|implements)\s+[^{};]+)?|\btype\s+[A-Za-z_$][\w$]*(?:<[^{}]*>)?\s*=)\s*$/;
const CODIGO_COM_TIPO = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/i;
export function membrosDoProdutor(raiz, ids, produtores) {
    const achados = [];
    if (!raiz || !ids.length || !produtores.length)
        return achados;
    const alternativas = ids.map(escapar).join('|');
    const rx = `${MEMBRO_DECLARADO}(${alternativas})[?!]?[[:space:]]*[:=]`;
    const casa = new RegExp(`^\\s*(?:(?:readonly|public|private|protected|static|declare|abstract|override)\\s+)*(${alternativas})[?!]?\\s*[:=](?![:=])`);
    const textos = new Map();
    for (const linha of (git(raiz, ['grep', '-n', '-I', '-E', '-e', rx]) ?? '').split('\n').filter(Boolean)) {
        const [arquivo, numero, ...resto] = linha.split(':');
        if (!CODIGO_COM_TIPO.test(arquivo) || /(?:^|\/)node_modules\//.test(arquivo) || !produtores.includes(pacoteDe(raiz, arquivo)))
            continue;
        const id = resto.join(':').match(casa)?.[1];
        if (!id)
            continue;
        if (!textos.has(arquivo)) {
            try {
                textos.set(arquivo, readFileSync(join(raiz, arquivo), 'utf8'));
            }
            catch {
                textos.set(arquivo, '');
            }
        }
        const texto = textos.get(arquivo) ?? '';
        const pos = texto.split('\n').slice(0, Number(numero) - 1).reduce((n, l) => n + l.length + 1, 0);
        const abre = chaveQueAbre(texto, pos);
        if (abre >= 0 && ABRE_O_TIPO.test(texto.slice(Math.max(0, abre - 200), abre)))
            achados.push({ id, arquivo });
    }
    return achados;
}
const VOCABULARIO_GENERICO = new Set(['read', 'write', 'state', 'interval', 'ms', 'branch', 'branches', 'id', 'ids', 'count', 'data', 'value', 'values',
    'item', 'items', 'list', 'type', 'status', 'time', 'date', 'config', 'options', 'result', 'results', 'error', 'errors', 'index', 'key', 'keys',
    'name', 'timeout', 'delay', 'retry', 'retries', 'limit', 'offset', 'page', 'size', 'total', 'max', 'min', 'start', 'end', 'enabled', 'loading',
    'is', 'has', 'get', 'set', 'last', 'first', 'next', 'prev', 'current', 'new', 'old', 'raw', 'payload', 'body', 'query', 'params', 'response',
    'request', 'url', 'path', 'at', 'by', 'from', 'to', 'of', 'on', 'in', 'job', 'jobs', 'queue', 'lock', 'version', 'flag', 'mode', 'source', 'target']);
export const nomeGenerico = id => String(id).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[\s_]+/).filter(Boolean).every(p => VOCABULARIO_GENERICO.has(p));
const ABRE_O_DEVOLVIDO = /(?:\breturn|=>)\s*\(?\s*$/;
function chaveQueAbre(texto, pos) {
    let fundo = 0;
    for (let i = pos - 1; i >= 0; i--) {
        const c = texto[i];
        if (c === '}')
            fundo++;
        else if (c === '{') {
            if (fundo === 0)
                return i;
            fundo--;
        }
    }
    return -1;
}
export function soProduzOIdentificador(texto, id) {
    const rx = new RegExp(`(['"]?)(?<![A-Za-z0-9_$])${escapar(id)}(?![A-Za-z0-9_$])\\1`, 'g');
    let alguma = false;
    for (const m of String(texto).matchAll(rx)) {
        alguma = true;
        const aspas = m[1];
        const depois = texto.slice(m.index + m[0].length);
        if (aspas && /^\s*=>/.test(depois))
            continue;
        if (/^\s*:(?!:)/.test(depois)) {
            const abre = chaveQueAbre(texto, m.index);
            if (abre >= 0 && ABRE_O_DEVOLVIDO.test(texto.slice(Math.max(0, abre - 40), abre)))
                continue;
        }
        return false;
    }
    return alguma;
}
// Só suprime opções com uso exclusivamente como chave literal; uma leitura,
// destruturação ou declaração de tipo pode representar contrato da entrega.
function soOpcoesLiterais(texto, id) {
    const fonte = String(texto ?? '');
    if (/\b(?:interface|type)\b|\b(?:const|let|var)\s*\{|\{[^{}]*\}\s*=/.test(fonte)) return false;
    const rx = new RegExp(`(?<![A-Za-z0-9_$])${escapar(id)}(?![A-Za-z0-9_$])`, 'g');
    const ocorrencias = [...fonte.matchAll(rx)];
    return ocorrencias.length > 0 && ocorrencias.every(m => /^['"]?\s*:(?!:)/.test(fonte.slice(m.index + m[0].length)));
}
export function consumidoresDaSaida(raiz, ids, produtores, extras = [], bibliotecasDaEntrega = []) {
    if (!raiz || !ids.length)
        return [];
    const deFora = new Set(produtores);
    const achados = [];
    const vistos = new Set();
    const cacheDasBibliotecas = new Map();
    const nodeModulesDosProdutores = [...new Set([...produtores, ''])].map(p => join(raiz, p, 'node_modules'));
    const consome = deDominio => deDominio.length >= 2 || deDominio.some(i => partes(i) >= 3);
    for (const onde of [{ topo: raiz, daqui: true }, ...extras.map(e => ({ topo: e.topo, daqui: false }))]) {
        const lista = git(onde.topo, ['grep', '-l', '-I', '-w', '-F', ...ids.flatMap(i => ['-e', i])]);
        for (const arquivo of (lista ?? '').split('\n').map(l => l.trim()).filter(Boolean)) {
            if (!CODIGO.test(arquivo) || /(?:^|\/)node_modules\//.test(arquivo) || vistos.has(arquivo))
                continue;
            const pacote = pacoteDe(onde.topo, arquivo);
            if (deFora.has(pacote))
                continue;
            let texto = '';
            try {
                texto = readFileSync(join(onde.topo, arquivo), 'utf8');
            }
            catch {
                continue;
            }
            const externos = importadosDeFora(onde.topo, pacote, texto);
            let usados = ids.filter(i => !externos.has(i) && new RegExp(`(?<![A-Za-z0-9_$])${i}(?![A-Za-z0-9_$])`).test(texto));
            usados = usados.filter(i => !soProduzOIdentificador(texto, i));
            if (!consome(usados.filter(i => !nomeGenerico(i))))
                continue;
            const bibliotecas = [...bibliotecasDaEntrega, ...bibliotecasImportadas(texto)];
            const ondes = [join(onde.topo, pacote, 'node_modules'), join(onde.topo, 'node_modules'), ...nodeModulesDosProdutores];
            const daBiblioteca = declaradosPorBiblioteca(ids, bibliotecas, ondes, cacheDasBibliotecas);
            usados = usados.filter(i => !daBiblioteca.has(i) || !soOpcoesLiterais(texto, i));
            if (consome(usados.filter(i => !nomeGenerico(i)))) {
                vistos.add(arquivo);
                achados.push({ arquivo: onde.daqui ? arquivo : relative(raiz, join(onde.topo, arquivo)), pacote, identificadores: usados, noRepo: arquivo, ...(onde.daqui ? {} : { checkout: onde.topo }) });
            }
        }
    }
    const comProducao = new Set(achados.filter(a => !ehTesteDoConsumidor(a.noRepo)).map(a => `${a.checkout ?? ''}\0${a.pacote}`));
    return achados
        .filter(a => !ehTesteDoConsumidor(a.noRepo) || comProducao.has(`${a.checkout ?? ''}\0${a.pacote}`))
        .sort((a, b) => Number(ehTesteDoConsumidor(a.noRepo)) - Number(ehTesteDoConsumidor(b.noRepo)) || b.identificadores.length - a.identificadores.length);
}
export function gatilhoDeContrato({ raiz = '', textos = [], previstos = [], extras } = {}) {
    const textual = gatilhoTextualDeContrato(textos);
    const produtores = [...new Set(previstos.filter(Boolean).map(a => pacoteDe(raiz, a)))];
    const citados = identificadoresDeSaida(textos);
    const usados = raiz ? declaradosForaDosProdutores(raiz, citados, produtores, previstos) : new Set();
    const deEntrada = raiz ? camposDeEntradaDoProdutor(raiz, citados, produtores) : new Set();
    const ids = citados.filter(i => !usados.has(i) && !deEntrada.has(i));
    const irmaos = checkoutsExtras(raiz, extras ?? process.env.MOTOR_CONSUMIDOR_EXTRA ?? '');
    const consumidores = raiz ? consumidoresDaSaida(raiz, ids, produtores, irmaos.usados, bibliotecasDaEntrega(raiz, previstos, produtores, textos)) : [];
    const dtoDaPropriaEntrega = Boolean(raiz) && produtores.length === 1 && !consumidores.length;
    const doTexto = soTocaArquivoExistenteNumPacote(raiz, previstos, produtores) ? textual.fortes : dtoDaPropriaEntrega ? textual.semDto : textual.motivos;
    const semSuperficie = previstos.filter(Boolean).length > 0 && previstos.filter(Boolean).every(ehFrontSemSuperficie) && !previstos.some(temSuperficieDeContrato);
    const motivos = [
        ...(semSuperficie ? doTexto.filter(m => !TERMO_DE_FRONT.test(m)) : doTexto),
        ...(consumidores.length ? [`identificadores de saida usados noutro pacote: ${consumidores.slice(0, 3).map(c => `${c.arquivo} (${c.identificadores.slice(0, 4).join(', ')})`).join('; ')}${consumidores.length > 3 ? ` e mais ${consumidores.length - 3}` : ''}`] : []),
    ];
    return { ativo: motivos.length > 0, porGrep: consumidores.length > 0, motivos, consumidores, extras: irmaos };
}
export function faltasDosContratos(plano, gatilho, origens = {}) {
    if (!gatilho?.ativo)
        return { faltas: [], avisos: [] };
    const contratos = Array.isArray(plano?.contratos) ? plano.contratos : [];
    const consumidores = gatilho.consumidores ?? [];
    if (!contratos.length) {
        if (!gatilho.porGrep && preenchido(plano?.semContratos))
            return { faltas: [], avisos: [] };
        const onde = consumidores.length ? ` — consumidor(es) no repo: ${consumidores.slice(0, 4).map(c => c.arquivo).join(', ')}` : '';
        return {
            faltas: [`contratos do consumidor: ${gatilho.motivos.slice(0, 3).join('; ')}${onde} — falta "contratos" (cada consumidor com os "arquivos" dele — o tipo e o componente que leem a saida —, os "campos" { nome, unidade, formato, significado, valores? } e o "teste" que fixa nomes e formato), que o projetista do Desenhar produz lendo o consumidor${gatilho.porGrep ? '' : '; ou "semContratos": "<por que nenhum outro pacote le a saida>"'}`],
            avisos: [],
        };
    }
    const noRepo = a => origens[a]?.caminho ?? (String(a).startsWith(PREFIXO_DO_REF) ? String(a).replace(REF_DO_CONSUMIDOR, '$2') : String(a));
    const cobertos = new Set(contratos.flatMap(c => (c?.arquivos ?? []).map(noRepo)));
    const pacotesCobertos = new Set([...cobertos].map(a => a.split('/')[0]));
    const nomes = new Set(contratos.flatMap(c => (c?.campos ?? []).map(f => f?.nome).filter(n => typeof n === 'string' && n)));
    const fora = consumidores.filter(c => {
        const caminho = c.noRepo ?? c.arquivo;
        if (nomes.size && !(c.identificadores ?? []).some(i => nomes.has(i)))
            return false;
        return !cobertos.has(caminho) && !pacotesCobertos.has(caminho.split('/')[0]);
    });
    return { faltas: [], avisos: fora.length ? [`consumidor achado no repo que nenhum contrato cobre: ${fora.slice(0, 5).map(c => `${c.arquivo} (${c.identificadores.slice(0, 3).join(', ')})`).join('; ')} — confira se ele le a saida desta tarefa`] : [] };
}
export function linhasDosContratos(plano) {
    const contratos = Array.isArray(plano?.contratos) ? plano.contratos : [];
    return contratos.flatMap((c, i) => [
        `  ${i + 1}. consumidor: ${c.consumidor} | arquivos: ${(c.arquivos ?? []).join(', ')} | teste: "${c.teste}"`,
        ...(c.campos ?? []).map(f => `     - ${f.nome} | unidade: ${f.unidade} | formato: ${f.formato}${f.valores?.length ? ` | valores exatos: ${f.valores.map(comoLiteral).join(', ')}` : ''}${f.exemplo ? ` | exemplo: ${f.exemplo}` : ''} | significado: ${f.significado}`),
    ]);
}
const TETO_POR_ARQUIVO = 4000;
const TETO_DO_BLOCO = 12000;
export function textoDoConsumidor(raiz, arquivos, origens = {}) {
    const partesDoBloco = [];
    let total = 0;
    for (const a of [...new Set(arquivos)]) {
        const lido = lerConsumidor(raiz, a, origens[a] ?? null);
        if (!lido.ok) {
            partesDoBloco.push(`--- ${a} (nao consegui ler: ${lido.erro})`);
            continue;
        }
        const { texto, origem } = lido;
        const de = origem.tipo === 'checkout' ? ` (checkout irmao ${origem.checkout}, HEAD ${String(origem.head).slice(0, 12)})` : origem.tipo === 'ref' ? ` (${origem.ref} = ${origem.sha.slice(0, 12)})` : '';
        if (total >= TETO_DO_BLOCO) {
            partesDoBloco.push(`--- ${a}${de} (fora do teto: leia no repositorio)`);
            continue;
        }
        const corte = texto.slice(0, Math.min(TETO_POR_ARQUIVO, TETO_DO_BLOCO - total));
        total += corte.length;
        partesDoBloco.push(`--- ${a}${de}${corte.length < texto.length ? ` (primeiros ${corte.length} de ${texto.length} caracteres)` : ''}\n${corte}`);
    }
    return partesDoBloco.join('\n');
}
export function arquivosDoConsumidor(plano, gatilho) {
    const doPlano = (Array.isArray(plano?.contratos) ? plano.contratos : []).flatMap(c => c?.arquivos ?? []);
    return doPlano.length ? [...new Set(doPlano)] : (gatilho?.consumidores ?? []).slice(0, 4).map(c => c.arquivo);
}
const TIPO_TS = /\.(?:d\.ts|ts|tsx)$/;
export function blocoDoConsumidor(raiz, plano, para, opcoes = {}) {
    const linhas = linhasDosContratos(plano);
    const arquivos = arquivosDoConsumidor(plano, opcoes.gatilho);
    if (!linhas.length && !(para === 'desenhar' && opcoes.gatilho?.ativo))
        return '';
    const consumidor = arquivos.length ? textoDoConsumidor(raiz, arquivos, opcoes.origens ?? {}) : '';
    const tipos = arquivos.filter(a => TIPO_TS.test(a));
    const pedido = {
        desenhar: [
            `CONTRATO DO CONSUMIDOR: a saida desta tarefa e lida por outro pacote (${(opcoes.gatilho?.motivos ?? []).slice(0, 2).join('; ') || 'o plano traz a tabela'}).`,
            `LEIA o consumidor ANTES de desenhar — o tipo e o componente que leem a saida: ${arquivos.join(', ') || '(procure no repositorio quem importa o tipo de saida)'}.`,
            'Entregue a tabela "contratos" no formato do plano: [{ "consumidor": "<pacote · tipo/componente>", "arquivos": [<o tipo>, <o componente>], "campos": [{ "nome", "unidade", "formato", "significado", "valores"?: [<os valores exatos, como as chaves do enum>] }], "teste": "<nome do teste que fixa nomes e formato>" }].',
            'O formato e o que o componente ENCAIXA na tela, nao o que parece natural no dominio: o texto que vem depois de "faturamento minimo: " ou entre "Ficar" e "sem faturar" e um valor ("23 dias", "R$ 9.000 em 30 dias"), nao uma frase; a chave e a que o tipo do consumidor declara, no idioma dele.',
            ...(linhas.length ? ['CONTRATOS JA ESCRITOS NO PLANO (revisao atual) — confira cada campo contra o consumidor; divergencia e achado [' + CLASSE_DO_CONTRATO + ']:', ...linhas] : []),
        ],
        provar: [
            'CONTRATOS DO CONSUMIDOR (a saida e lida por outro pacote):',
            ...linhas,
            'Escreva UM teste por contrato, com o nome do campo "teste" no titulo: ele FIXA os nomes e o formato da saida que o consumidor le — como um snapshot do formato: as chaves, a unidade, o padrao do texto, os valores exatos.',
            tipos.length ? `O consumidor tem tipo TypeScript no repositorio (${tipos.join(', ')}): se o pacote do produtor o alcanca (import relativo ou alias), o teste o importa e confere a compatibilidade pelo tipo (atribuicao tipada, \`satisfies\`); se nao alcanca, fixa pelo valor.` : '',
        ],
        construir: [
            'CONTRATOS DO CONSUMIDOR (a saida e lida por outro pacote):',
            ...linhas,
            'A saida tem de bater com o consumidor: o nome, a unidade, o formato e os valores exatos de cada campo — nao o que pareceria natural no dominio.',
        ],
        juiz: [
            'CONTRATOS DO CONSUMIDOR (a saida desta tarefa e lida por outro pacote):',
            ...linhas,
            `Confira o diff CONTRA O CONSUMIDOR (abaixo): divergencia de nome, unidade, formato ou valor entre o que o diff produz e o que o consumidor le e achado de correcao [${CLASSE_DO_CONTRATO}] — cite o campo, o arquivo do consumidor e a linha do diff. Frase inteira onde o componente encaixa um valor, chave em outro idioma, unidade trocada: tudo e [${CLASSE_DO_CONTRATO}].`,
            ...(opcoes.divergencias?.length ? [`CONFERENCIA DO MOTOR (deterministica, pelos "valores" da tabela) — ja e achado [${CLASSE_DO_CONTRATO}]; confirme e diga o que mudar:`, ...opcoes.divergencias.map(d => `  - ${d}`)] : []),
        ],
    }[para];
    return [...pedido.filter(Boolean), ...(consumidor ? ['O CONSUMIDOR, como esta no repositorio:', consumidor] : [])].join('\n');
}
const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)(['"])([^'"]+)\1/gm;
const EXTENSOES_DO_IMPORT = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '/index.ts', '/index.tsx', '/index.js'];
export function semComentariosDeJson(texto) {
    let saida = '';
    let i = 0;
    const s = String(texto ?? '');
    while (i < s.length) {
        const c = s[i];
        if (c === '"') {
            let j = i + 1;
            while (j < s.length && s[j] !== '"')
                j += s[j] === '\\' ? 2 : 1;
            saida += s.slice(i, j + 1);
            i = j + 1;
            continue;
        }
        if (c === '/' && s[i + 1] === '/') {
            while (i < s.length && s[i] !== '\n')
                i++;
            continue;
        }
        if (c === '/' && s[i + 1] === '*') {
            const fim = s.indexOf('*/', i + 2);
            i = fim === -1 ? s.length : fim + 2;
            continue;
        }
        saida += c;
        i++;
    }
    return saida.replace(/,(\s*[}\]])/g, '$1');
}
export function aliasesDoTsconfig(raiz, arquivo) {
    let dir = dirname(arquivo);
    for (;;) {
        const caminho = join(raiz, dir, 'tsconfig.json');
        if (existsSync(caminho)) {
            try {
                const texto = semComentariosDeJson(readFileSync(caminho, 'utf8'));
                const co = JSON.parse(texto)?.compilerOptions ?? {};
                const base = join(dir, co.baseUrl ?? '.');
                return Object.entries(co.paths ?? {})
                    .filter(([a, alvos]) => a.endsWith('/*') && Array.isArray(alvos) && String(alvos[0] ?? '').endsWith('/*'))
                    .map(([a, alvos]) => [a.slice(0, -1), `${join(base, String(alvos[0]).slice(0, -1)).replace(/\/+$/, '')}/`]);
            }
            catch {
                return [];
            }
        }
        if (dir === '.' || dir === '' || dir === '/')
            return [];
        dir = dirname(dir);
    }
}
export function importadosPelaEntrega(raiz, producao, rxTeste, saltos = 2, ler = leitorDoDisco(raiz)) {
    const vistos = new Set(producao);
    const achados = [];
    let fronteira = [...producao];
    for (let n = 0; n < saltos && fronteira.length; n++) {
        const proxima = [];
        for (const arquivo of fronteira) {
            const texto = ler(arquivo);
            if (!texto)
                continue;
            for (const m of texto.matchAll(IMPORT)) {
                const especificador = m[2];
                let base = null;
                if (especificador.startsWith('./') || especificador.startsWith('../'))
                    base = join(dirname(arquivo), especificador);
                else {
                    const alias = aliasesDoTsconfig(raiz, arquivo).find(([prefixo]) => especificador.startsWith(prefixo));
                    if (alias)
                        base = alias[1] + especificador.slice(alias[0].length);
                }
                if (!base)
                    continue;
                const alvo = EXTENSOES_DO_IMPORT.map(e => base + e).find(c => {
                    try {
                        return statSync(join(raiz, c)).isFile();
                    }
                    catch {
                        return false;
                    }
                });
                if (!alvo || alvo.startsWith('..') || vistos.has(alvo) || rxTeste.test(alvo) || !CODIGO.test(alvo))
                    continue;
                vistos.add(alvo);
                achados.push(alvo);
                proxima.push(alvo);
            }
        }
        fronteira = proxima;
    }
    return achados;
}
const leitorDoDisco = raiz => a => { try {
    return readFileSync(join(raiz, a), 'utf8');
}
catch {
    return '';
} };
export function leitorDaArvore(raiz, arvore) {
    if (!arvore)
        return leitorDoDisco(raiz);
    return a => git(raiz, ['cat-file', 'blob', `${arvore}:${a}`]) ?? '';
}
const MEMBRO_DE_UNIAO = /(?<!\|)\|(?!\|)\s*(['"`])[^'"`\n]*\1|(['"`])[^'"`\n]*\2(?=\s*(?<!\|)\|(?!\|))/g;
const ALIAS_DE_LITERAL = /\btype\s+[A-Za-z_$][\w$]*\s*=\s*(['"`])[^'"`\n]*\1/g;
const semLiteraisDeTipo = texto => String(texto).replace(MEMBRO_DE_UNIAO, ' ').replace(ALIAS_DE_LITERAL, ' ');
const LITERAL_PRODUZIDO = /(?:(?<![=!<>])=(?![=>])|=>|\breturn\b|\byield\b|(?<![?:])\?(?![?.:])|\?\?|\|\||(?<![:?]):(?!:))\s*((['"`])[^'"`\n]*\2|-?\d+(?:\.\d+)?(?![\w$.])|true\b|false\b)/g;
const soLiteraisProduzidos = texto => [...semLiteraisDeTipo(texto).matchAll(LITERAL_PRODUZIDO)].map(m => ` = ${m[1]}`).join('\n');
function literalNoCodigo(v) {
    if (typeof v === 'string')
        return new RegExp(`(['"\`])${escapar(v)}(?:\\1|(?=\\\\[nrt]|[;, ]|\\$\\{)[^'"\`\\n]*\\1)`);
    return new RegExp(`(?<![\\w$.'"\`])${escapar(String(v))}(?![\\w$'"\`]|\\.\\d)`);
}
export function conferirValoresDosContratos(raiz, plano, arquivos, rxTeste = /\.(?:test|spec)\.[a-z]+$/, ler = leitorDoDisco(raiz)) {
    const contratos = Array.isArray(plano?.contratos) ? plano.contratos : [];
    if (!contratos.some(c => (c?.campos ?? []).some(f => f?.valores?.length)))
        return [];
    const doConsumidor = new Set(contratos.flatMap(c => c?.arquivos ?? []));
    const producao = arquivos.filter(a => CODIGO.test(a) && !rxTeste.test(a));
    if (!producao.length)
        return [];
    const alcancados = importadosPelaEntrega(raiz, producao, rxTeste, 2, ler).filter(a => !doConsumidor.has(a));
    const texto = [...producao, ...alcancados].map(a => doConsumidor.has(a) ? soLiteraisProduzidos(ler(a)) : ler(a)).join('\n');
    const divergencias = [];
    for (const [i, c] of contratos.entries()) {
        for (const f of c?.campos ?? []) {
            if (!f?.valores?.length)
                continue;
            const faltam = f.valores.filter(v => !literalNoCodigo(v).test(texto));
            if (faltam.length)
                divergencias.push(`contratos[${i}] (${c.consumidor}) campo "${f.nome}": o consumidor (${(c.arquivos ?? [])[0] ?? '?'}) espera ${f.valores.map(comoLiteral).join(', ')}; o codigo da entrega nao tem ${faltam.map(comoLiteral).join(', ')}`);
        }
    }
    return divergencias;
}
const LINHA_DE_VALORES = /contratos\[(\d+)\] \(([^)]*)\) campo "([^"]+)": o consumidor/;
const CLASSE_NA_LINHA = /\[c-[a-z-]+\]/;
export function divergenciasDeValoresDoMotivo(motivo) {
    const linhas = String(motivo ?? '').split('\n');
    const divergencias = linhas.filter(l => LINHA_DE_VALORES.test(l)).map(l => l.trim());
    const soValores = divergencias.length > 0 && linhas.filter(l => CLASSE_NA_LINHA.test(l)).every(l => LINHA_DE_VALORES.test(l));
    return { divergencias, soValores };
}
const PLANO_COM_ERRO = /(?:erro|errad\w*|incorret\w*|grafia|divergen\w*|desatualizad\w*)[^.\n]{0,90}(?:plano|tabela de contratos|contratos\[)|(?:plano|tabela de contratos|contratos\[)[^.\n]{0,90}(?:erro|errad\w*|incorret\w*|grafia|divergen\w*)/;
export function erroDoPlanoNoReparo({ divergencias = [], resumo = '', semDiff = false }) {
    const nao = { erroDoPlano: false, mensagem: '', campos: [] };
    if (!semDiff || !divergencias.length)
        return nao;
    const normal = String(resumo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (!PLANO_COM_ERRO.test(normal))
        return nao;
    const campos = divergencias.map(d => d.match(LINHA_DE_VALORES)).filter(Boolean).map(m => `contratos[${m[1]}].campos[${m[3]}].valores (${m[2]})`);
    if (!campos.length || campos.length < divergencias.length)
        return nao;
    return {
        erroDoPlano: true,
        campos,
        mensagem: `o reparo voltou sem mudar o codigo e diz que o erro esta na tabela do plano — reveja ${campos.join('; ')} e aprove a revisao (hii plano <arquivo>): os valores novos que o codigo entregue ja traz nao refazem as microtasks (E-271). Outra volta do reparador de codigo nao muda a tabela`,
    };
}
export function comConferenciaDosContratos(veredito, divergencias) {
    if (!divergencias?.length)
        return veredito;
    const ids = String(veredito?.criterio ?? '').split(/[,;\s]+/).map(s => s.trim()).filter(Boolean);
    const criterio = [...new Set([...ids, CLASSE_DO_CONTRATO])].join(', ');
    const verdict = String(veredito?.verdict ?? '').toUpperCase() === 'APPROVED' ? 'CONDITIONAL' : veredito?.verdict;
    const texto = divergencias.map(d => `[${CLASSE_DO_CONTRATO}] (conferencia do motor) ${d}`).join('\n');
    return { ...veredito, verdict, criterio, reason: [String(veredito?.reason ?? '').trim(), texto].filter(Boolean).join('\n') };
}
