import { existsSync, readFileSync, statSync, lstatSync } from 'node:fs';
import { basename, relative, resolve, isAbsolute, sep } from 'node:path';
import { run } from './git.mjs';
import { ocultarSegredos } from './evidencias.mjs';
const EXTENSOES_DE_CODIGO = /\.(?:[cm]?[jt]sx?)$/;
const FLAGS_COM_VALOR = {
    jest: new Set(['--config', '-c', '--rootDir', '--selectProjects', '--testNamePattern', '-t']),
    eslint: new Set(['--config', '-c', '--ext', '--format', '-f', '--resolve-plugins-relative-to', '--rulesdir', '--ignore-path', '--parser', '--parser-options', '--max-warnings']),
    prettier: new Set(['--config', '--ignore-path', '--parser', '--plugin']),
};
function soFlags(argumentos, comValor) {
    const out = [];
    for (let i = 0; i < argumentos.length; i++) {
        const a = argumentos[i];
        if (!a.startsWith('-'))
            continue;
        out.push(a);
        if (comValor.has(a) && i + 1 < argumentos.length)
            out.push(argumentos[++i]);
    }
    return out;
}
const ATRIBUICAO_DO_ENV = /^[A-Za-z_][A-Za-z0-9_]*=/;
export function ferramentaDe(comando) {
    if (basename(comando.binario) !== 'env')
        return basename(comando.binario);
    const dentro = (comando.argumentos ?? []).find(a => !ATRIBUICAO_DO_ENV.test(a));
    return dentro ? basename(dentro) : 'env';
}
export function comandoInteiroSeAlcanca(comando, arquivos) {
    const dir = comando.diretorio === '.' ? '' : String(comando.diretorio ?? '').replace(/\/+$/, '');
    return arquivos.some(a => !dir || a === dir || a.startsWith(`${dir}/`)) ? { ...comando } : null;
}
export function comandoEscopado(comando, arquivos) {
    if (basename(comando.binario) === 'env') {
        const args = comando.argumentos ?? [];
        const i = args.findIndex(a => !ATRIBUICAO_DO_ENV.test(a));
        if (i < 0)
            return null;
        const dentro = comandoEscopado({ ...comando, binario: args[i], argumentos: args.slice(i + 1) }, arquivos);
        return dentro ? { ...comando, argumentos: [...args.slice(0, i), dentro.binario, ...dentro.argumentos] } : null;
    }
    const ferramenta = basename(comando.binario);
    const dir = comando.diretorio === '.' ? '' : comando.diretorio.replace(/\/+$/, '');
    const locais = arquivos
        .filter(a => !dir || a.startsWith(`${dir}/`))
        .map(a => (dir ? a.slice(dir.length + 1) : a));
    if (!locais.length)
        return null;
    const codigo = locais.filter(a => EXTENSOES_DE_CODIGO.test(a));
    if (codigo.some(a => a.startsWith('-'))) return null;
    switch (ferramenta) {
        case 'tsc':
            return codigo.length ? { ...comando } : null;
        case 'jest':
            return codigo.length
                ? { ...comando, argumentos: [...soFlags(comando.argumentos, FLAGS_COM_VALOR.jest), '--passWithNoTests', '--findRelatedTests', ...codigo] }
                : null;
        case 'eslint':
            return codigo.length ? { ...comando, argumentos: [...soFlags(comando.argumentos, FLAGS_COM_VALOR.eslint), ...codigo] } : null;
        case 'prettier':
            return codigo.length ? { ...comando, argumentos: [...soFlags(comando.argumentos, FLAGS_COM_VALOR.prettier).filter(a => a !== '--check'), '--check', ...codigo] } : null;
        default:
            return null;
    }
}
export function comandoDeAjuste(comando, arquivos) {
    if (basename(comando.binario) === 'env') {
        const args = comando.argumentos ?? [];
        const i = args.findIndex(a => !ATRIBUICAO_DO_ENV.test(a));
        if (i < 0)
            return null;
        const dentro = comandoDeAjuste({ ...comando, binario: args[i], argumentos: args.slice(i + 1) }, arquivos);
        return dentro ? { ...comando, argumentos: [...args.slice(0, i), dentro.binario, ...dentro.argumentos] } : null;
    }
    const ferramenta = basename(comando.binario);
    if (ferramenta !== 'prettier' && ferramenta !== 'eslint')
        return null;
    const escopado = comandoEscopado(comando, arquivos);
    if (!escopado)
        return null;
    const argumentos = ferramenta === 'prettier'
        ? escopado.argumentos.map(a => (a === '--check' || a === '-c' ? '--write' : a))
        : ['--fix', ...escopado.argumentos.filter(a => a !== '--fix')];
    return { ...escopado, argumentos };
}
function caminhoSemSymlink(raiz, caminho) {
  if (typeof caminho !== 'string' || isAbsolute(caminho)) return false
  const base = resolve(raiz), alvo = resolve(base, caminho), rel = relative(base, alvo)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return false
  let atual = base
  try {
    if (lstatSync(atual).isSymbolicLink()) return false
    for (const parte of rel.split(sep).filter(Boolean)) {
      atual = resolve(atual, parte)
      if (lstatSync(atual).isSymbolicLink()) return false
    }
    return true
  } catch { return false }
}
function caminhoDeclaradoInseguro(raiz, caminho) {
    if (typeof caminho !== 'string' || !caminho || isAbsolute(caminho) || /^[A-Za-z]:/.test(caminho) || caminho.split(/[\\/]/).includes('..')) return true;
    let atual = resolve(raiz);
    for (const parte of caminho.split(/[\\/]/).filter(Boolean)) {
        atual = resolve(atual, parte);
        try { if (lstatSync(atual).isSymbolicLink()) return true; }
        catch (e) { return e?.code !== 'ENOENT'; }
    }
    return false;
}
export function arquivosParaAjustar(raiz, declarados, tocados) {
    const arquivos = new Set();
    const pastas = [];
    for (const a of declarados) {
        if (!caminhoSemSymlink(raiz, a)) continue
        let st = null;
        try {
            st = statSync(resolve(raiz, a));
        }
        catch {
            continue;
        }
        if (st.isFile())
            arquivos.add(a);
        else if (st.isDirectory())
            pastas.push(a.endsWith('/') ? a : `${a}/`);
    }
    for (const t of tocados ?? []) {
        if (pastas.some(d => t.startsWith(d)) && caminhoSemSymlink(raiz, t) && existsSync(resolve(raiz, t)))
            arquivos.add(t);
    }
    return [...arquivos];
}
export async function ajustarFormatacao(p) {
    const executar = p.executar ?? run;
    const ler = p.ler ?? (c => { try {
        return readFileSync(c, 'utf8');
    }
    catch {
        return null;
    } });
    if (process.env.MOTOR_AJUSTE_DE_FORMATACAO === '0' || p.microtask.escopo === 'read-only')
        return { rodados: [], alterados: [] };
    const arquivos = arquivosParaAjustar(p.raiz, p.microtask.arquivos ?? [], p.tocados ?? null);
    if (!arquivos.length)
        return { rodados: [], alterados: [] };
    const antes = new Map(arquivos.map(a => [a, ler(resolve(p.raiz, a))]));
    const ids = new Set(p.microtask.criterios ?? []);
    const vistos = new Set();
    const rodados = [];
    const ajustes = p.criterios
        .filter(c => c.comando && (p.todosOsCriterios ? c.obrigatorio !== false : ids.has(c.id)))
        .map(c => comandoDeAjuste((c.comando), arquivos))
        .filter(Boolean)
        .sort((a, b) => Number(ferramentaDe(b) === 'eslint') - Number(ferramentaDe(a) === 'eslint'));
    for (const ajuste of ajustes) {
        const chave = JSON.stringify([ajuste.binario, ajuste.argumentos, ajuste.diretorio]);
        if (vistos.has(chave))
            continue;
        vistos.add(chave);
        const cwd = resolve(p.raiz, ajuste.diretorio);
        if (!caminhoSemSymlink(p.raiz, ajuste.diretorio))
            continue;
        await executar(ajuste.binario, ajuste.argumentos, { cwd, timeoutMs: ajuste.timeoutMs });
        rodados.push(comandoParaExibir(ajuste.binario, ajuste.argumentos));
    }
    const alterados = arquivos.filter(a => ler(resolve(p.raiz, a)) !== antes.get(a));
    return { rodados, alterados };
}
export async function preChecarMicrotask(p) {
    const executar = p.executar ?? run;
    const rodados = [];
    const pulados = [];
    const alheios = [];
    const inconclusivos = [];
    if (p.microtask.escopo === 'read-only')
        return { rodados, pulados: ['microtask read-only'], alheios, inconclusivos };
    const arquivos = Array.isArray(p.tocados)
        ? arquivosParaAjustar(p.raiz, p.microtask.arquivos ?? [], p.tocados)
        : (p.microtask.arquivos ?? []).filter(a => caminhoSemSymlink(p.raiz, a));
    const candidatos = [...(p.microtask.arquivos ?? []), ...(Array.isArray(p.tocados) ? p.tocados : [])];
    for (const caminho of candidatos) {
        if (caminhoDeclaradoInseguro(p.raiz, caminho))
            inconclusivos.push(`caminho inseguro na pre-checagem: ${caminho}`);
    }
    if (!arquivos.length)
        return { rodados, pulados: ['microtask sem arquivo previsto existente'], alheios, inconclusivos };
    const ids = new Set(p.microtask.criterios ?? []);
    const vistos = new Set();
    const tocados = Array.isArray(p.tocados) ? new Set(p.tocados) : null;
    for (const c of p.criterios) {
        if (!ids.has(c.id) || !c.comando)
            continue;
        const porArquivo = tocados && POR_ARQUIVO.has(ferramentaDe((c.comando)));
        const naoTocados = porArquivo ? arquivos.filter(a => !tocados.has(a)) : [];
        if (naoTocados.length) {
            const deFora = comandoEscopado((c.comando), naoTocados);
            if (deFora) {
                const r = await rodarEscopado(p.raiz, deFora, executar);
                if (r && !r.ok)
                    alheios.push({ criterio: c.id, comando: r.comando, saida: r.saida, arquivos: naoTocados });
            }
        }
        const julgados = porArquivo ? arquivos.filter(a => tocados.has(a)) : arquivos;
        if (julgados.some(a => a.split(/[\\/]/).some(parte => parte.startsWith('-')))) { const motivo = `${c.id} (nome de arquivo ambiguo)`; pulados.push(motivo); inconclusivos.push(motivo); continue };
        const escopado = comandoEscopado((c.comando), julgados)
            ?? (porArquivo ? null : comandoInteiroSeAlcanca((c.comando), julgados));
        if (!escopado) {
            pulados.push(`${c.id} (${porArquivo ? 'nada que a microtask tocou para julgar' : 'nenhum arquivo da microtask debaixo do diretorio do criterio'})`);
            continue;
        }
        const chave = JSON.stringify([escopado.binario, escopado.argumentos, escopado.diretorio]);
        if (vistos.has(chave))
            continue;
        vistos.add(chave);
        const cwd = resolve(p.raiz, escopado.diretorio);
        if (!caminhoSemSymlink(p.raiz, escopado.diretorio)) {
            const motivo = `${c.id} (diretorio fora do worktree ou inseguro)`;
            pulados.push(motivo); inconclusivos.push(motivo);
            continue;
        }
        const r = await executar(escopado.binario, escopado.argumentos, { cwd, timeoutMs: escopado.timeoutMs });
        const ok = !r.err && !r.timeout;
        const completa = [r.stdout, r.stderr].filter(Boolean).join('\n');
        rodados.push({
            criterio: c.id,
            ok,
            diretorio: escopado.diretorio,
            ...(!ok ? { regras: regrasDoEslint(completa) } : {}),
            comando: comandoParaExibir(escopado.binario, escopado.argumentos),
            saida: ocultarSegredos([r.stdout, r.stderr, r.err?.message ?? ''].filter(Boolean).join('\n')).split('\n').filter(Boolean).slice(-12).join('\n'),
            ...(!ok && basename(escopado.binario) === 'jest' ? { testesQueFalharam: testesQueFalharam(completa, escopado.diretorio) } : {}),
            ...(!ok ? { modulosAusentes: modulosAusentes(completa, p.raiz, escopado.diretorio) } : {}),
        });
    }
    return { rodados, pulados, alheios, inconclusivos };
}
const POR_ARQUIVO = new Set(['eslint', 'prettier']);
async function rodarEscopado(raiz, escopado, executar) {
    const cwd = resolve(raiz, escopado.diretorio);
    if (!caminhoSemSymlink(raiz, escopado.diretorio))
        return null;
    const r = await executar(escopado.binario, escopado.argumentos, { cwd, timeoutMs: escopado.timeoutMs });
    return {
        ok: !r.err && !r.timeout,
        comando: comandoParaExibir(escopado.binario, escopado.argumentos),
        saida: ocultarSegredos([r.stdout, r.stderr, r.err?.message ?? ''].filter(Boolean).join('\n')).split('\n').filter(Boolean).slice(-12).join('\n'),
    };
}
const LINHA_DO_ESLINT = /^\s*\d+:\d+\s+error\s+(.*?)\s{2,}(\S+)\s*$/;
const PARSE_DO_ESLINT = /^\s*\d+:\d+\s+error\s+Parsing error/i;
export function errosDeLintQueIndependem(saida) {
    const linhas = [];
    for (const l of String(saida ?? '').split('\n')) {
        if (PARSE_DO_ESLINT.test(l)) {
            linhas.push(l.trim());
            continue;
        }
        const m = l.match(LINHA_DO_ESLINT);
        if (m && !m[2].includes('/'))
            linhas.push(l.trim());
    }
    return linhas;
}
export async function lintDosTestesDoProvar(p) {
    const executar = p.executar ?? run;
    const testes = p.testes.filter(a => caminhoSemSymlink(p.raiz, a));
    const ids = new Set(p.ids ?? []);
    const recusas = [];
    const avisos = [];
    const rodados = [];
    const vistos = new Set();
    if (!testes.length)
        return { motivo: '', avisos, rodados };
    for (const c of p.criterios) {
        if (!c.comando || (ids.size && !ids.has(c.id)) || p.ehDeTeste(c))
            continue;
        const ferramenta = ferramentaDe((c.comando));
        if (!POR_ARQUIVO.has(ferramenta))
            continue;
        const escopado = comandoEscopado((c.comando), testes);
        if (!escopado)
            continue;
        const chave = JSON.stringify([escopado.binario, escopado.argumentos, escopado.diretorio]);
        if (vistos.has(chave))
            continue;
        vistos.add(chave);
        const r = await rodarEscopado(p.raiz, escopado, executar);
        if (!r)
            continue;
        rodados.push(`${c.id} ${r.ok ? 'ok' : 'REPROVOU'}`);
        if (r.ok)
            continue;
        const independem = ferramenta === 'eslint' ? errosDeLintQueIndependem(r.saida) : [];
        if (independem.length)
            recusas.push(`${c.id} (${r.comando})\n${independem.join('\n')}`);
        else
            avisos.push(`${c.id} reprovou nos testes do Provar so por regra que pode depender do codigo que ainda nao existe (import, tipo, formato) — nao recusa; a evidencia cobra o que sobrar: ${r.saida.split('\n').slice(-4).join(' / ').slice(0, 400)}`);
    }
    return {
        motivo: recusas.length ? `o lint dos testes do Provar reprovou por erro que nao depende do codigo que ainda nao existe — corrija nos testes (o reparo do Construir nao deve pagar por isso):\n${recusas.join('\n\n')}` : '',
        avisos,
        rodados,
    };
}
const JEST_SEM_MODULO = /Cannot find module '([^']+)' from '([^']+)'/g;
const TSC_SEM_MODULO = /^(\S+?\.[cm]?[jt]sx?)\(\d+,\d+\): error TS(?:2307|2834|2835): Cannot find module '([^']+)'/gm;
const EXTENSOES_TENTADAS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '/index.ts', '/index.tsx', '/index.js'];
function pathsDoTsconfig(dir) {
  if (!caminhoSemSymlink(dir, 'tsconfig.json')) return { base: dir, paths: {} }
    try {
        const cru = readFileSync(resolve(dir, 'tsconfig.json'), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[^:"])\/\/.*$/gm, '$1').replace(/,(\s*[}\]])/g, '$1');
        const opcoes = JSON.parse(cru)?.compilerOptions ?? {};
        return { base: resolve(dir, opcoes.baseUrl ?? '.'), paths: opcoes.paths ?? {} };
    }
    catch {
        return { base: dir, paths: {} };
    }
}
function alvoDoEspecificador(especificador, deArquivo, cwd, tsconfig) {
    if (especificador.startsWith('.'))
        return resolve(cwd, deArquivo, '..', especificador);
    for (const [padrao, destinos] of Object.entries(tsconfig.paths)) {
        const prefixo = padrao.replace(/\*$/, '');
        if (!padrao.endsWith('*') ? especificador !== padrao : !especificador.startsWith(prefixo))
            continue;
        const resto = especificador.slice(prefixo.length);
        const destino = String(destinos?.[0] ?? '');
        if (destino)
            return resolve(tsconfig.base, destino.replace(/\*$/, '') + (padrao.endsWith('*') ? resto : ''));
    }
    return '';
}
export function modulosAusentes(saida, raiz, diretorio = '.') {
  if (!caminhoSemSymlink(raiz, diretorio || '.')) return []
    const cwd = resolve(raiz, diretorio || '.');
    const tsconfig = pathsDoTsconfig(cwd);
    const vistos = new Set();
    const pares = [
        ...[...String(saida ?? '').matchAll(JEST_SEM_MODULO)].map(m => ({ especificador: m[1], de: m[2] })),
        ...[...String(saida ?? '').matchAll(TSC_SEM_MODULO)].map(m => ({ especificador: m[2], de: m[1] })),
    ];
    for (const { especificador, de } of pares) {
        const alvo = alvoDoEspecificador(especificador, de, cwd, tsconfig);
        const rel = alvo ? relative(resolve(raiz), alvo) : '';
        if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel) || caminhoDeclaradoInseguro(raiz, rel))
            continue;
        const semExtensao = alvo.replace(/\.[cm]?js$/, '');
        const candidatos = [alvo, ...EXTENSOES_TENTADAS.map(e => semExtensao + e)];
        if (candidatos.some(c => caminhoDeclaradoInseguro(raiz, relative(resolve(raiz), c))))
            continue;
        if (candidatos.some(c => existsSync(c)))
            continue;
        const extensao = (de.match(/\.[cm]?[jt]sx?$/) ?? ['.ts'])[0].replace(/^\.(spec|test)\./, '.');
        vistos.add(relative(raiz, semExtensao + extensao).split('\\').join('/'));
    }
    return [...vistos].sort();
}
export function testesQueFalharam(saida, diretorio = '.') {
    const prefixo = diretorio === '.' || !diretorio ? '' : `${diretorio.replace(/\/+$/, '')}/`;
    const vistos = new Set();
    for (const linha of String(saida ?? '').split('\n')) {
        const m = linha.match(/^\s*FAIL\s+(\S+)/);
        if (m)
            vistos.add(prefixo + m[1].replace(/^\.\//, ''));
    }
    return [...vistos].sort();
}
export function falhaDeTesteRepetida(r, m, anterior) {
    const falhos = [...new Set(r.rodados.filter(x => !x.ok).flatMap(x => x.testesQueFalharam ?? []))].sort();
    if (!falhos.length)
        return null;
    const proprios = new Set(m.arquivos ?? []);
    const alheios = falhos.filter(f => !proprios.has(f));
    const assinatura = falhos.join('|');
    return { assinatura, vezes: anterior?.assinatura === assinatura ? (anterior.vezes ?? 1) + 1 : 1, alheios };
}
const REGRA_DO_ESLINT = /^\s*\d+:\d+\s+(?:error|warning)\s+.*?\s{2,}(\S+)\s*$/;
export function regrasDoEslint(saida) {
    return [...new Set(String(saida ?? '').split('\n').map(l => l.match(REGRA_DO_ESLINT)?.[1]).filter(Boolean))].sort();
}
function argumentoDeShell(valor) {
    const texto = ocultarSegredos(String(valor));
    return /^[A-Za-z0-9_./:@%+=,-]+$/.test(texto) ? texto : `'${texto.replace(/'/g, `'"'"'`)}'`;
}
function comandoParaExibir(binario, argumentos) {
    return [binario, ...argumentos].map(argumentoDeShell).join(' ');
}
export function comandosParaRodarAntesDeDevolver(r) {
    return [...new Set(r.rodados.filter(x => !x.ok).map(x => `${x.diretorio && x.diretorio !== '.' ? `cd ${argumentoDeShell(x.diretorio)} && ` : ''}${x.comando}`))];
}
export function motivoDaPreChecagem(r) {
    const falhas = r.rodados.filter(x => !x.ok);
    const inconclusivos = Array.isArray(r.inconclusivos) ? [...new Set(r.inconclusivos)] : [];
    if (!falhas.length && !inconclusivos.length)
        return '';
    if (!falhas.length)
        return `pre-checagem inconclusiva: ${inconclusivos.join('; ')}`;
    const comandos = comandosParaRodarAntesDeDevolver(r);
    return [
        `pre-checagem do write set reprovou: ${falhas.map(f => `${f.criterio} (${f.comando})${f.regras?.length ? `\nregra(s) que falharam: ${f.regras.join(', ')}` : ''}\n${f.saida}`).join('\n\n')}`,
        ...(inconclusivos.length ? [`pre-checagem inconclusiva: ${inconclusivos.join('; ')}`] : []),
        `ANTES DE DEVOLVER rode o MESMO comando no seu write set e leia a saida INTEIRA (nao so a ultima regra); so devolva quando ele sair limpo: ${comandos.map(c => `\`${c}\``).join(' ; ')}`,
    ].join('\n\n');
}
export function linhaDasVoltasDaPreChecagem(voltas) {
    if (voltas.length < 2)
        return '';
    return `voltas anteriores da pre-checagem reprovaram em: ${voltas.slice(0, -1).map((v, i) => `volta ${i + 1}: ${v.regras.join(', ') || '(sem regra identificada)'}`).join(' | ')} — cada volta expunha uma regra nova; rode o comando completo antes de devolver.`;
}
