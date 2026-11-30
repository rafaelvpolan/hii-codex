import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, lstatSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { run, runGit } from './git.mjs';
import { globParaRegex } from './esqueleto.mjs';
import { arquivosEntreArvores, fatorDeTimeout, ocultarSegredos, runnerAusente } from './evidencias.mjs';
import { lerCadeia } from './cadeia.mjs';
export function provadorDaCadeia(raiz = '') {
    try {
        return String(lerCadeia(raiz).fases.find(f => f.id === 'provar')?.especialista ?? 'chagas').toLowerCase();
    }
    catch {
        return 'chagas';
    }
}
export function regexDeTeste(elenco, provador = 'chagas') {
    const quem = elenco?.especialistas?.find(e => e.id === provador);
    if (quem?.arquivos) {
        try {
            return new RegExp(quem.arquivos);
        }
        catch { }
    }
    return /(?:(?:^|\/)(?:tests?|__tests__|specs?)\/|\.(?:test|spec)\.[a-z]+$|_test\.[a-z]+$|(?:^|\/)test_[^/]+\.py$)/;
}
// Seleciona provas pela dependência transitiva e pelo critério compartilhado.
// Uma prova futura ou de outra entrega não autoriza este escritor.
export function provadoresAncestrais(m, todas, provador = 'chagas', criteriosDeTeste = null) {
    const porId = new Map(todas.map(x => [x.id, x])), visitados = new Set(), resultado = [];
    const visitar = id => {
        if (visitados.has(id)) return;
        visitados.add(id);
        const tarefa = porId.get(id);
        if (!tarefa) return;
        for (const dep of tarefa.dependeDe ?? []) visitar(dep);
        if (String(tarefa.agente ?? '').toLowerCase() === provador && tarefa.escopo !== 'read-only' &&
            (tarefa.criterios ?? []).some(c => (m.criterios ?? []).includes(c) && (!criteriosDeTeste || criteriosDeTeste.has(c)))) resultado.push(tarefa);
    };
    for (const dep of m.dependeDe ?? []) visitar(dep);
    return resultado;
}
export function provaAntesDoCodigo(m, todas, feitas, elenco, provador = 'chagas') {
    if (String(m?.agente ?? '').toLowerCase() !== provador)
        return false;
    const papelDe = new Map((elenco?.especialistas ?? []).map(e => [e.id, e.papel]));
    return todas.some(x => x.id !== m.id && !x.reparo && !feitas.includes(x.id) && x.escopo !== 'read-only' &&
        String(x.agente ?? '').toLowerCase() !== provador &&
        (!papelDe.has(x.agente) || papelDe.get(x.agente) === 'implementador'));
}
const NAO_E_TESTE = /^(?:eslint|prettier|tsc|vue-tsc|biome|stylelint|ruff|black|flake8|mypy|phpstan|pint|knip|depcheck|golangci-lint)$/;
const PARECE_TESTE = /(?:^|[^a-z])(?:tests?|testes?|specs?|jest|vitest|mocha|ava|pytest|phpunit|pest|rspec|minitest)(?:[^a-z]|$)/i;
export function ehCriterioDeTeste(c) {
    if (!c?.comando?.binario)
        return false;
    const bin = basename(c.comando.binario);
    if (NAO_E_TESTE.test(bin))
        return false;
    if (/(?:^|[^a-z])(?:lint|typecheck|type-check|format|audit|build)(?:[^a-z]|$)/i.test(c.id) && !/test|spec/i.test(c.id))
        return false;
    const args = c.comando.argumentos ?? [];
    if (bin === 'node')
        return args.includes('--test');
    return PARECE_TESTE.test(`${c.id} ${bin} ${args.join(' ')}`);
}
const FLAGS_COM_VALOR = {
    jest: ['--config', '-c', '--rootDir', '--selectProjects', '--testNamePattern', '-t', '--reporters', '--testTimeout', '--maxWorkers', '-w', '--coverageDirectory', '--outputFile'],
    vitest: ['--config', '-c', '--root', '-r', '--dir', '--project', '--reporter', '--environment', '--pool', '--testNamePattern', '-t', '--outputFile'],
    mocha: ['--config', '--require', '-r', '--reporter', '-R', '--timeout', '-t', '--ui', '-u', '--grep', '-g', '--extension', '--file', '--ignore'],
    pytest: ['-c', '-k', '-m', '-p', '--rootdir', '--maxfail', '-o', '--cov', '--cov-config', '--junitxml', '-W'],
    node: ['--import', '--require', '-r', '--loader', '--experimental-loader', '--test-reporter', '--test-reporter-destination', '--test-name-pattern', '--test-skip-pattern', '--test-concurrency', '--env-file', '--conditions', '-C', '--test-timeout'],
    ava: ['--match', '-m', '--timeout', '-T', '--concurrency', '-c', '--config', '--node-arguments'],
    rspec: ['--require', '-r', '--format', '-f', '--out', '-o', '--tag', '-t', '--example', '-e', '--pattern', '-P'],
};
const SUBCOMANDOS = { vitest: ['run', 'watch', 'related', 'dev'] };
const RUNNERS = new Set([...Object.keys(FLAGS_COM_VALOR), 'py.test']);
function desembrulhar(cmd) {
    const bin = basename(cmd.binario).replace(/\.(?:cmd|js|mjs)$/, '');
    const args = cmd.argumentos ?? [];
    if (RUNNERS.has(bin))
        return { runner: bin === 'py.test' ? 'pytest' : bin, prefixo: [], resto: args };
    if ((bin === 'npx' || bin === 'bunx' || bin === 'yarn') && RUNNERS.has(args[0]))
        return { runner: args[0], prefixo: [args[0]], resto: args.slice(1) };
    if (bin === 'pnpm' && args[0] === 'exec' && RUNNERS.has(args[1]))
        return { runner: args[1], prefixo: args.slice(0, 2), resto: args.slice(2) };
    return { runner: '', prefixo: [], resto: args };
}
const META_DE_REGEX = /[()|[\]{}+^$\\]/;
export function posicionalEmRegex(alvo) {
    if (!META_DE_REGEX.test(alvo))
        return null;
    try {
        return new RegExp(alvo);
    }
    catch {
        return null;
    }
}
function noAlcance(alvo, arquivo, runner) {
    const rx = runner === 'jest' ? posicionalEmRegex(alvo) : null;
    if (rx)
        return rx.test(arquivo) || rx.test(`/${arquivo}`);
    if (/[*?]/.test(alvo))
        return globParaRegex(alvo).test(arquivo);
    const limpo = alvo.replace(/^\.\//, '').replace(/\/+$/, '');
    if (!limpo || limpo === '.')
        return true;
    if (arquivo === limpo || arquivo.startsWith(`${limpo}/`))
        return true;
    return runner === 'jest' && arquivo.includes(limpo);
}
const CONFIGS_PADRAO_DO_JEST = ['jest.config.ts', 'jest.config.js', 'jest.config.mjs', 'jest.config.cjs', 'jest.config.cts', 'jest.config.json'];
const LITERAL_DE_TEXTO = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/y;
const textoDoLiteral = corpo => corpo.replace(/\\(.)/g, '$1');
function valoresDaChave(texto, chave) {
    const achadas = [...texto.matchAll(new RegExp(`(?<![\\w$.])['"]?${chave}['"]?\\s*:\\s*`, 'g'))];
    if (!achadas.length)
        return undefined;
    if (achadas.length > 1)
        return null;
    let i = achadas[0].index + achadas[0][0].length;
    const uma = () => {
        LITERAL_DE_TEXTO.lastIndex = i;
        const m = LITERAL_DE_TEXTO.exec(texto);
        if (!m || (m[1] === '`' && m[2].includes('${')))
            return null;
        i = LITERAL_DE_TEXTO.lastIndex;
        return textoDoLiteral(m[2]);
    };
    if (texto[i] === '/') {
        const m = texto.slice(i).match(/^\/((?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\n])+)\/[a-z]*/);
        return m ? [m[1]] : null;
    }
    if (texto[i] !== '[') {
        const v = uma();
        return v === null ? null : [v];
    }
    i++;
    const valores = [];
    for (;;) {
        while (/[\s,]/.test(texto[i] ?? ''))
            i++;
        if (texto[i] === ']')
            return valores;
        const v = uma();
        if (v === null)
            return null;
        valores.push(v);
    }
}
function dentroDaRaizReal(raiz, alvo) {
    try {
        const rel = relative(realpathSync(raiz), realpathSync(alvo));
        return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
    } catch { return false; }
}
function lerConfigDoJest(cwd, declarada, raiz) {
    if (declarada.trim().startsWith('{')) {
        try {
            return { fonte: 'config inline', json: JSON.parse(declarada) };
        }
        catch {
            return null;
        }
    }
    const caminho = declarada ? resolve(cwd, declarada) : CONFIGS_PADRAO_DO_JEST.map(n => join(cwd, n)).find(c => existsSync(c));
    if (!caminho) {
        try {
            const pacote = join(cwd, 'package.json');
            if (!dentroDaRaizReal(raiz, pacote)) return null;
            const jest = JSON.parse(readFileSync(pacote, 'utf8'))?.jest;
            return jest && typeof jest === 'object' ? { fonte: 'package.json (jest)', json: jest } : null;
        }
        catch {
            return null;
        }
    }
    let texto = '';
    try {
        if (!dentroDaRaizReal(raiz, caminho)) return null;
        texto = readFileSync(caminho, 'utf8');
    }
    catch {
        return null;
    }
    const fonte = relative(cwd, caminho) || basename(caminho);
    if (caminho.endsWith('.json')) {
        try {
            return { fonte, json: JSON.parse(texto) };
        }
        catch {
            return null;
        }
    }
    return { fonte, texto };
}
function valoresDaConfig(config, chave) {
    if (config.json) {
        const v = config.json[chave];
        if (v === undefined)
            return undefined;
        const lista = Array.isArray(v) ? v : [v];
        return lista.every(x => typeof x === 'string') ? lista : null;
    }
    return valoresDaChave(config.texto, chave);
}
export function filtroDaConfigDoJest(cwd, flags, raiz = cwd) {
    if (!dentroDaRaizReal(raiz, cwd)) return null;
    let declarada = '';
    for (let i = 0; i < flags.length; i++) {
        if (flags[i] === '-c' || flags[i] === '--config')
            declarada = flags[i + 1] ?? '';
        else if (flags[i].startsWith('--config='))
            declarada = flags[i].slice('--config='.length);
    }
    const config = lerConfigDoJest(cwd, declarada, raiz);
    if (!config || valoresDaConfig(config, 'projects') !== undefined)
        return null;
    const testRegex = valoresDaConfig(config, 'testRegex');
    const testMatch = valoresDaConfig(config, 'testMatch');
    const ignorar = valoresDaConfig(config, 'testPathIgnorePatterns');
    if (testRegex === null || testMatch === null || ignorar === null)
        return null;
    const semRootDir = v => v.replace(/<rootDir>/g, '');
    let padroes;
    try {
        if (testRegex?.length)
            padroes = testRegex.map(r => new RegExp(semRootDir(r)));
        else if (testMatch?.length) {
            if (testMatch.some(g => /[(){}!]/.test(g)))
                return null;
            padroes = testMatch.map(g => globParaRegex(semRootDir(g)));
        }
        else
            return null;
        const ignorados = (ignorar ?? []).map(r => new RegExp(semRootDir(r)));
        const casa = (rx, a) => rx.test(a) || rx.test(`/${a}`);
        return { fonte: config.fonte, reconhece: a => padroes.some(rx => casa(rx, a)) && !ignorados.some(rx => casa(rx, a)) };
    }
    catch {
        return null;
    }
}
export function comandoDosTestes(comando, arquivos, raiz = '') {
    const dir = comando.diretorio === '.' || !comando.diretorio ? '' : comando.diretorio.replace(/\/+$/, '');
    const locais = arquivos.filter(a => !dir || a.startsWith(`${dir}/`)).map(a => (dir ? a.slice(dir.length + 1) : a));
    if (!locais.length)
        return { comando: null, alcance: [], motivo: 'nenhum arquivo de teste debaixo do diretorio do criterio' };
    if (raiz && !dentroDaRaizReal(raiz, resolve(raiz, dir || '.')))
        return { comando: null, alcance: [], motivo: 'diretorio do criterio fora da arvore ou inacessivel' };
    const { runner, prefixo, resto } = desembrulhar(comando);
    if (!runner)
        return { comando: null, alcance: locais.map(a => (dir ? `${dir}/${a}` : a)), motivo: `o motor nao sabe restringir "${basename(comando.binario)} ${resto.join(' ')}" a arquivo: rodou o criterio inteiro` };
    if (runner === 'node' && !resto.includes('--test'))
        return { comando: null, alcance: [], motivo: 'node sem --test nao roda teste' };
    const comValor = FLAGS_COM_VALOR[runner] ?? [];
    const flags = [];
    const posicionais = [];
    for (let i = 0; i < resto.length; i++) {
        const a = resto[i];
        if (a.startsWith('-')) {
            flags.push(a);
            if (!a.includes('=') && comValor.includes(a) && i + 1 < resto.length)
                flags.push(resto[++i]);
            continue;
        }
        posicionais.push(a);
    }
    const sub = SUBCOMANDOS[runner]?.includes(posicionais[0]) ? [posicionais.shift()] : [];
    let alcance = posicionais.length ? locais.filter(a => posicionais.some(p => noAlcance(p, a, runner))) : locais;
    if (!alcance.length)
        return { comando: null, alcance: [], motivo: `os testes novos nao casam o alcance do criterio (${posicionais.join(' ')})` };
    const daConfig = runner === 'jest' && raiz ? filtroDaConfigDoJest(join(raiz, dir), flags, raiz) : null;
    if (runner === 'jest' && !daConfig)
        return { comando: null, alcance: [], motivo: 'configuracao do Jest nao pode ser interpretada: alcance inconclusivo' };
    if (daConfig) {
        alcance = alcance.filter(a => daConfig.reconhece(a));
        if (!alcance.length)
            return { comando: null, alcance: [], motivo: `os testes novos nao casam o testRegex/testMatch da config do jest do criterio (${daConfig.fonte})` };
    }
    const extra = runner === 'jest' ? ['--runTestsByPath'] : [];
    return {
        comando: { ...comando, argumentos: [...prefixo, ...sub, ...flags, ...extra, ...alcance] },
        alcance: alcance.map(a => (dir ? `${dir}/${a}` : a)),
        motivo: '',
    };
}
const NENHUM_TESTE = /No tests found|No test files found|no tests ran|collected 0 items|must contain at least one test|ℹ tests 0\b|# tests 0\b/i;
export function classificar(r) {
    if (r.ausente)
        return { estado: 'inconclusivo', motivo: r.ausente };
    if (r.timeout)
        return { estado: 'inconclusivo', motivo: 'inconclusivo por tempo — sob carga, rode de novo ou suba MOTOR_TIMEOUT_FATOR (ex.: 2)' };
    if (r.exitCode === null)
        return { estado: 'inconclusivo', motivo: 'o comando nao executou (binario ausente ou morto por sinal)' };
    if (r.exitCode === 126 || r.exitCode === 127)
        return { estado: 'inconclusivo', motivo: `exit=${r.exitCode}: comando nao encontrado` };
    if (NENHUM_TESTE.test(r.saida))
        return { estado: 'inconclusivo', motivo: 'nenhum teste rodou' };
    return r.exitCode === 0 ? { estado: 'verde', motivo: '' } : { estado: 'vermelho', motivo: '' };
}
const SO_IMPORT = /ERR_MODULE_NOT_FOUND|Cannot find module|Cannot find package|Module not found|does not provide an export named|is not exported|has no exported member|Failed to (?:load|resolve) (?:url|import)|Cannot resolve module|ModuleNotFoundError|ImportError|No module named|is not a function|is not a constructor|is not defined/;
const DE_ASSERCAO = /AssertionError|ERR_ASSERTION|AssertionFailedError|Failed asserting|expect\(|toBe\(|toEqual|Expected[: ]/;
export function vermelhoSoDeImport(saida) {
    const s = String(saida ?? '');
    return SO_IMPORT.test(s) && !DE_ASSERCAO.test(s);
}
const trechoDe = texto => ocultarSegredos(String(texto ?? '')).split('\n').map(l => l.trimEnd()).filter(Boolean).slice(-12).join('\n').slice(-800);
export async function rodarComando(raiz, comando, executar = run) {
    const cwd = join(raiz, comando.diretorio && comando.diretorio !== '.' ? comando.diretorio : '');
    const ausente = runnerAusente(cwd, comando);
    const inicio = performance.now();
    const r = ausente ? null : await executar(comando.binario, comando.argumentos, { cwd, timeoutMs: Math.round((comando.timeoutMs ?? 240000) * fatorDeTimeout()) });
    const exitCode = !r ? null : r.err ? (typeof r.err.code === 'number' ? r.err.code : null) : 0;
    const saida = r ? [r.stdout, r.stderr, r.err?.message ?? ''].filter(Boolean).join('\n') : '';
    const c = classificar({ exitCode, timeout: !!r?.timeout, saida, ausente });
    return { exitCode, timeout: !!r?.timeout, ...c, vermelhoDeImport: c.estado === 'vermelho' && vermelhoSoDeImport(saida), trecho: trechoDe(ausente || saida), ms: Math.round(performance.now() - inicio) };
}
export function comandosDaProva(criterios, arquivos, ids = [], raiz = '') {
    const deTeste = criterios.filter(c => ehCriterioDeTeste(c) && (!ids.length || ids.includes(c.id)));
    const comandos = [];
    const vistos = new Set();
    const alcancados = new Set();
    const avisos = [];
    for (const c of deTeste) {
        const montado = comandoDosTestes(c.comando, arquivos, raiz);
        let cmd = montado.comando;
        let restrito = true;
        if (!cmd && montado.alcance.length) {
            cmd = { ...c.comando };
            restrito = false;
            avisos.push(`${c.id}: ${montado.motivo}`);
        }
        if (!cmd) {
            if (montado.motivo) avisos.push(`${c.id}: ${montado.motivo}`);
            continue;
        }
        for (const a of montado.alcance)
            alcancados.add(a);
        const chave = JSON.stringify([cmd.binario, cmd.argumentos, cmd.diretorio]);
        if (vistos.has(chave))
            continue;
        vistos.add(chave);
        comandos.push({ criterio: c.id, binario: cmd.binario, argumentos: [...cmd.argumentos], diretorio: cmd.diretorio ?? '.', timeoutMs: cmd.timeoutMs ?? 240000, restrito });
    }
    return { comandos, semCriterio: !deTeste.length, foraDeAlcance: arquivos.filter(a => !alcancados.has(a)), avisos };
}
export async function testesDaMicrotask(raiz, antes, agora, rx, previstos = []) {
    const mudados = antes ? await arquivosEntreArvores(raiz, antes, agora) : null;
    const candidatos = mudados ?? previstos;
    return candidatos.filter(a => rx.test(a) && !ehAuxiliarDeTeste(a) && existsSync(join(raiz, a)));
}
const SUFIXO_DE_TESTE = /(?:\.(?:test|spec)\.[a-z]+$|_test\.[a-z]+$|(?:^|\/)test_[^/]+\.py$)/;
const PASTA_AUXILIAR = /(?:^|\/)(?:tests?|specs?)\//;
export function ehAuxiliarDeTeste(a) {
    return PASTA_AUXILIAR.test(a) && !/(?:^|\/)__tests__\//.test(a) && !SUFIXO_DE_TESTE.test(a);
}
export async function blobsNaArvore(raiz, arvore, arquivos) {
    if (!arvore || !arquivos.length)
        return {};
    const r = await runGit(raiz, ['ls-tree', '-r', '-z', arvore, '--', ...arquivos]);
    if (r.err)
        return {};
    const saida = {};
    for (const registro of r.stdout.split('\0')) {
        const m = registro.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);
        if (m)
            saida[m[2]] = m[1];
    }
    return saida;
}
export function juizoDoVermelho(prova, resultados, testes) {
    if (!testes.length)
        return { ok: false, motivo: 'o Provar nao criou nem alterou arquivo de teste nenhum: nao ha vermelho para provar' };
    if (prova.semCriterio)
        return { ok: false, motivo: `o plano nao tem criterio de teste com comando: o motor nao tem como rodar ${testes.join(', ')} — inclua o comando de teste do perfil no plano` };
    if (prova.foraDeAlcance.length)
        return { ok: false, motivo: `os testes novos ${prova.foraDeAlcance.join(', ')} nao estao no alcance de nenhum criterio de teste do plano: a evidencia nunca os rodaria — mova o teste para onde o comando de teste olha, ou ajuste o criterio` };
    if (!Array.isArray(prova.comandos) || !prova.comandos.length || !Array.isArray(resultados) || resultados.length !== prova.comandos.length)
        return { ok: false, motivo: 'a prova não executou todos os comandos de teste previstos' };
    if (resultados.some(r => !r || !['verde', 'vermelho', 'inconclusivo'].includes(r.estado) ||
        (r.estado === 'vermelho' && (!Number.isSafeInteger(r.exitCode) || r.exitCode === 0 || r.timeout))))
        return { ok: false, motivo: 'resultado da prova do vermelho inválido ou incompleto' };
    const inconclusivos = resultados.filter(r => r.estado === 'inconclusivo');
    if (inconclusivos.length)
        return { ok: false, motivo: `nao consegui rodar os testes novos: ${inconclusivos.map(r => `${r.comando.join(' ')} — ${r.motivo}`).join('; ')}` };
    const verdes = resultados.filter(r => r.estado === 'verde');
    if (verdes.length)
        return { ok: false, motivo: `o teste nao prova nada: passou antes de o codigo existir (${verdes.map(r => `${r.comando.join(' ')} => exit=0`).join('; ')}). Teste que ja nasce verde prova que compila, nao que cobre o comportamento novo` };
    return { ok: true, motivo: '' };
}
export function normalizarFormatacao(texto) {
    const s = String(texto ?? '');
    let saida = '';
    let i = 0;
    while (i < s.length) {
        const c = s[i];
        const d = s[i + 1];
        if (c === '/' && (d === '/' || d === '*')) {
            const fim = d === '/' ? s.indexOf('\n', i) : s.indexOf('*/', i + 2);
            const ate = fim < 0 ? s.length : d === '/' ? fim : fim + 2;
            saida += s.slice(i, ate).replace(/\s+/g, '');
            i = ate;
            continue;
        }
        if (c === '"' || c === "'" || c === '`') {
            let j = i + 1;
            while (j < s.length && s[j] !== c) {
                if (s[j] === '\\')
                    j++;
                else if (c !== '`' && s[j] === '\n')
                    break;
                j++;
            }
            saida += s.slice(i, j + 1);
            i = j + 1;
            continue;
        }
        if (!/\s/.test(c))
            saida += c;
        i++;
    }
    return saida;
}
export function prettierDoProjeto(raiz, caminho) {
    const limite = resolve(raiz);
    let dir = dirname(resolve(raiz, caminho));
    while (dir.startsWith(limite)) {
        const bin = join(dir, 'node_modules', '.bin', 'prettier');
        if (existsSync(bin))
            return { bin, cwd: dir };
        if (dir === limite)
            break;
        dir = dirname(dir);
    }
    return null;
}
export function formatarComPrettier(p, caminho, texto, timeoutMs = 30000) {
    return new Promise(resolver => {
        let saida = '';
        let fim = false;
        let relogio;
        const acabar = v => {
            if (fim)
                return;
            fim = true;
            clearTimeout(relogio);
            resolver(v);
        };
        let filho;
        try {
            filho = spawn(p.bin, ['--stdin-filepath', caminho], { cwd: p.cwd });
        }
        catch {
            resolver(null);
            return;
        }
        relogio = setTimeout(() => { filho.kill('SIGKILL'); acabar(null); }, timeoutMs);
        filho.stdout.on('data', d => { saida += d; });
        filho.stdin.on('error', () => { });
        filho.on('error', () => acabar(null));
        filho.on('close', code => acabar(code === 0 ? saida : null));
        filho.stdin.end(texto);
    });
}
export async function comoMudou(raiz, caminho, blobAntes, blobAgora) {
    if (!blobAntes || !blobAgora)
        return 'conteudo';
    const ler = async (sha) => {
        const r = await runGit(raiz, ['cat-file', 'blob', sha]);
        return r.err ? null : r.stdout;
    };
    const [a, b] = await Promise.all([ler(blobAntes), ler(blobAgora)]);
    if (a === null || b === null)
        return 'conteudo';
    if (normalizarFormatacao(a) === normalizarFormatacao(b))
        return 'formatacao';
    const p = prettierDoProjeto(raiz, caminho);
    if (!p)
        return 'conteudo';
    const [fa, fb] = await Promise.all([formatarComPrettier(p, caminho, a), formatarComPrettier(p, caminho, b)]);
    return fa !== null && fb !== null && normalizarFormatacao(fa) === normalizarFormatacao(fb) ? 'formatacao' : 'conteudo';
}
function caminhoSeguroDoRefazer(caminho, permiteRaiz = false) {
  if (typeof caminho !== 'string' || caminho.includes('\0')) return false
  const normal = caminho.replace(/\\/g, '/')
  if (normal.startsWith('/') || /^[a-z]:/i.test(normal) || normal.startsWith('~')) return false
  const partes = normal.split('/')
  if (partes.includes('..')) return false
  return permiteRaiz || partes.some(p => p && p !== '.')
}
function diretorioSemSymlink(raiz, caminho) {
  let atual = raiz
  try {
    for (const parte of caminho.replace(/\\/g, '/').split('/').filter(p => p && p !== '.')) {
      atual = join(atual, parte)
      if (lstatSync(atual).isSymbolicLink()) return false
    }
    return true
  } catch { return false }
}
export async function arvoreDoRefazer(raiz, base, testes, diretorios) {
  if (!Array.isArray(testes) || !Array.isArray(diretorios) || testes.some(t => !caminhoSeguroDoRefazer(t)) || diretorios.some(d => !caminhoSeguroDoRefazer(d, true))) throw new Error('caminho inválido na árvore de refazer')
    const indice = join(tmpdir(), `motor-refazer-indice-${process.pid}-${randomUUID()}`);
    const comIndice = args => runGit(raiz, args, { GIT_INDEX_FILE: indice });
    const destino = mkdtempSync(join(tmpdir(), 'motor-vermelho-'));
    const limpar = () => rmSync(destino, { recursive: true, force: true });
    const falha = (o, r) => new Error(`nao consegui montar a arvore do refazer (${o}): ${(r.stderr || r.err?.message || '').trim().split('\n')[0]}`);
    try {
        let r = await comIndice(['read-tree', base]);
        if (r.err)
            throw falha(`read-tree ${String(base).slice(0, 12)}`, r);
        for (const t of testes) {
            const h = await runGit(raiz, ['hash-object', '-w', '--', t]);
            if (h.err)
                throw falha(`hash-object ${t}`, h);
            r = await comIndice(['update-index', '--add', '--cacheinfo', `100644,${h.stdout.trim()},${t}`]);
            if (r.err)
                throw falha(`update-index ${t}`, r);
        }
        const escrita = await comIndice(['write-tree']);
        if (escrita.err)
            throw falha('write-tree', escrita);
        const arvore = escrita.stdout.trim();
        const tudo = diretorios.some(d => !d || d === '.');
        let caminhos = ['.'];
        if (!tudo) {
            const raso = await runGit(raiz, ['ls-tree', arvore]);
            const daRaiz = raso.err ? [] : raso.stdout.split('\n').map(l => l.match(/^\d+ blob [0-9a-f]+\t(.+)$/)?.[1]).filter(Boolean);
            caminhos = [...new Set([...diretorios, ...testes, ...daRaiz])];
        }
        const tar = join(destino, '.motor-refazer.tar');
        r = await runGit(raiz, ['archive', '--format=tar', '-o', tar, arvore, '--', ...caminhos]);
        if (r.err)
            throw falha('archive', r);
        r = await run('tar', ['-xf', tar, '-C', destino]);
        rmSync(tar, { force: true });
        if (r.err)
            throw falha('tar', r);
        for (const d of new Set(['.', ...diretorios])) {
            const origem = join(raiz, d, 'node_modules');
            const alvo = join(destino, d, 'node_modules');
            if (!existsSync(origem) || existsSync(alvo) || relative(destino, alvo).startsWith('..'))
                continue;
            if (!existsSync(join(destino, d)) || !diretorioSemSymlink(destino, d))
                continue;
            symlinkSync(origem, alvo);
        }
        return { dir: destino, arvore, limpar };
    }
    catch (e) {
        limpar();
        throw e;
    }
    finally {
        rmSync(indice, { force: true });
    }
}
export function baseDoRegistro(registro) {
    if (!registro)
        return '';
    return ((registro.isolada || registro.refeito) ? registro.arvoreDaProva : registro.arvore) || '';
}
export async function vermelhoQueAtravessa(p) {
    const provador = p.provador ?? 'chagas';
    const ficam = [];
    for (const v of p.registros ?? []) {
        const m = (p.plano.microtasks ?? []).find(x => x.id === v.microtask);
        if (!m || String(m.agente ?? '').toLowerCase() !== provador)
            continue;
        const arquivos = v.arquivos ?? [];
        const comandos = v.comandos ?? [];
        if (!arquivos.length || !comandos.length || !comandos.every(c => typeof c.exitCode === 'number' && c.exitCode !== 0))
            continue;
        const caminhos = arquivos.map(a => a.caminho);
        const blobs = await blobsNaArvore(p.raiz, p.arvore, caminhos);
        if (!arquivos.every(a => a.blob && blobs[a.caminho] === a.blob))
            continue;
        const prova = comandosDaProva(p.plano.criterios ?? [], caminhos, m.criterios ?? [], p.raiz);
        if (prova.semCriterio || prova.foraDeAlcance.length)
            continue;
        const chave = c => JSON.stringify([c.comando, c.diretorio ?? '.']);
        const agora = prova.comandos.map(c => chave({ comando: [c.binario, ...c.argumentos], diretorio: c.diretorio })).sort();
        const antes = comandos.map(chave).sort();
        if (JSON.stringify(agora) !== JSON.stringify(antes))
            continue;
        ficam.push({ ...v, carregadoDaRevisao: p.revisaoAnterior });
    }
    return ficam;
}
export async function provarOVermelhoDosTestes(p) {
    const prova = comandosDaProva(p.criterios, p.testes, p.ids ?? [], p.raiz);
    const resultados = [];
    if (p.testes.length && !prova.semCriterio && !prova.foraDeAlcance.length) {
        for (const c of prova.comandos)
            resultados.push({ criterio: c.criterio, comando: [c.binario, ...c.argumentos], diretorio: c.diretorio, timeoutMs: c.timeoutMs, restrito: c.restrito, ...await rodarComando(p.raiz, c, p.executar) });
    }
    const juizo = juizoDoVermelho(prova, resultados, p.testes);
    if (!juizo.ok)
        return { ok: false, motivo: juizo.motivo, avisos: [] };
    const blobs = await blobsNaArvore(p.raiz, p.arvore, p.testes);
    return {
        ok: true,
        motivo: '',
        avisos: prova.avisos,
        registro: {
            microtask: p.rotulo,
            instante: new Date().toISOString(),
            arvore: p.arvore,
            arquivos: p.testes.map(caminho => ({ caminho, blob: blobs[caminho] ?? '' })),
            comandos: resultados.map(r => ({ criterio: r.criterio, comando: r.comando, diretorio: r.diretorio, timeoutMs: r.timeoutMs, restrito: r.restrito, exitCode: r.exitCode, vermelhoDeImport: !!r.vermelhoDeImport, trecho: r.trecho })),
            vermelhoDeImport: resultados.length > 0 && resultados.every(r => r.vermelhoDeImport),
        },
    };
}
