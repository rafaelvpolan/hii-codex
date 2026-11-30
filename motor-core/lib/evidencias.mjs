import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { run, runGit } from './git.mjs';
import { validarPlano } from './contrato.mjs';
import { ehCriterioDeTeste, nenhumTesteRodou, temTestesIgnorados } from './resultado-de-teste.mjs';
export function escreverAtomico(arquivo, conteudo) {
    const temporario = `${arquivo}.${process.pid}.${randomUUID()}.tmp`;
    const fd = openSync(temporario, 'wx', 0o600);
    try {
        try { writeFileSync(fd, conteudo); } finally { closeSync(fd); }
        renameSync(temporario, arquivo);
    } finally {
        rmSync(temporario, { force: true });
    }
}
export function ocultarSegredos(texto) {
    let limpo = String(texto ?? '');
    for (const [nome, valor] of Object.entries(process.env)) {
        if (/TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY/i.test(nome) && valor && valor.length >= 6)
            limpo = limpo.replaceAll(valor, '[REDACTED]');
    }
    return limpo.replace(/(Bearer\s+)\S+/gi, '$1[REDACTED]')
        .replace(/((?:token|password|secret|api[_-]?key)\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED]')
        .replace(/\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07]*(?:\x07|\x1b\\))/g, '');
}
function dentroDoWorktree(wt, caminho) {
    const raiz = realpathSync(wt);
    const alvo = realpathSync(resolve(raiz, caminho));
    const rel = relative(raiz, alvo);
    if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`))
        throw new Error('caminho sai do worktree, inclusive por symlink');
    return alvo;
}
export async function fingerprintDoTrabalho(wt, escopo = null) {
    return (await arvoreDoTrabalho(wt, escopo)).fingerprint;
}
export function escopoDaEntrega(plano) {
    if (!plano)
        return null;
    if (Array.isArray(plano.entrega) && plano.entrega.length)
        return [...new Set(plano.entrega)];
    const microtasks = plano.microtasks ?? [];
    if (!microtasks.length || microtasks.some(m => !(m.arquivos ?? []).length))
        return null;
    return [...new Set(microtasks.flatMap(m => m.arquivos).map(a => a.split('/')[0]))].sort();
}
async function escopoValido(wt, escopo) {
    if (!escopo?.length)
        return null;
    const validos = [];
    for (const e of escopo) {
        if (existsSync(resolve(wt, e))) {
            validos.push(e);
            continue;
        }
        const rastreado = await runGit(wt, ['ls-files', '--', e]);
        if (!rastreado.err && rastreado.stdout.trim())
            validos.push(e);
    }
    return validos.length ? validos : null;
}
export async function arvoreDoTrabalho(wt, escopoPedido = null) {
    const escopo = await escopoValido(wt, escopoPedido);
    const indice = join(tmpdir(), `motor-indice-${process.pid}-${randomUUID()}`);
    const comIndice = args => runGit(wt, args, { GIT_INDEX_FILE: indice });
    try {
        await prepararIndice(wt, indice, comIndice);
        const adicionado = await comIndice(['add', '-A', ...(escopo ? ['--', ...escopo] : [])]);
        if (adicionado.err)
            throw new Error(`nao foi possivel indexar o worktree: ${adicionado.err.message}`);
        if (escopo) {
            const temHead = await comIndice(['rev-parse', '--verify', '-q', 'HEAD']);
            if (!temHead.err) {
                const reset = await comIndice(['reset', '-q', 'HEAD', '--', '.', ...escopo.map(e => `:(exclude)${e}`)]);
                if (reset.err)
                    throw new Error(`nao foi possivel isolar a entrega do resto da arvore: ${reset.err.message}`);
            }
        }
        const arvore = await comIndice(['write-tree']);
        if (arvore.err)
            throw new Error(`nao foi possivel calcular a arvore do worktree: ${arvore.err.message}`);
        const sha = arvore.stdout.trim();
        if (!/^[a-f0-9]{40,64}$/.test(sha))
            throw new Error('arvore do worktree invalida');
        return { arvore: sha, fingerprint: createHash('sha256').update(sha).digest('hex'), escopo };
    }
    finally {
        rmSync(indice, { force: true });
    }
}
async function copiarIndice(wt, destino) {
    const caminho = await runGit(wt, ['rev-parse', '--git-path', 'index']);
    if (caminho.err)
        return `git rev-parse --git-path index falhou: ${(caminho.stderr || caminho.err.message).trim()}`;
    const origem = resolve(wt, caminho.stdout.trim());
    if (!existsSync(origem))
        return `nao ha arquivo de indice em ${origem}`;
    try {
        const { atimeMs, mtimeMs } = statSync(origem);
        copyFileSync(origem, destino);
        utimesSync(destino, Math.floor(atimeMs / 1000), Math.floor(mtimeMs / 1000));
        return '';
    }
    catch (e) {
        return `nao consegui copiar ${origem}: ${e instanceof Error ? e.message : String(e)}`;
    }
}
async function prepararIndice(wt, indice, comIndice) {
    if (!await copiarIndice(wt, indice))
        return;
    const lido = await comIndice(['read-tree', 'HEAD']);
    if (lido.err && !/unknown revision|not a valid object name|ambiguous argument/i.test(`${lido.err.message} ${lido.stderr}`)) {
        throw new Error(`nao foi possivel vincular evidencia ao git: ${lido.err.message}`);
    }
}
export async function arvoreDoIndice(wt) {
    const indice = join(tmpdir(), `motor-indice-${process.pid}-${randomUUID()}`);
    const comIndice = args => runGit(wt, args, { GIT_INDEX_FILE: indice });
    try {
        const falhou = await copiarIndice(wt, indice);
        if (falhou)
            throw new Error(`nao consegui ler o indice real (${falhou}) — sem ele a base seria o HEAD e as fases anteriores sumiriam do julgamento`);
        const arvore = await comIndice(['write-tree']);
        if (arvore.err)
            throw new Error(`nao foi possivel gravar a arvore do indice (conflito nao resolvido?): ${(arvore.stderr || arvore.err.message).trim()}`);
        const sha = arvore.stdout.trim();
        if (!/^[a-f0-9]{40,64}$/.test(sha))
            throw new Error('arvore do indice invalida');
        return sha;
    }
    finally {
        rmSync(indice, { force: true });
    }
}
export async function diffContraArvore(wt, ref, opcoes = {}) {
    const arvore = opcoes.arvore || (await arvoreDoTrabalho(wt, opcoes.escopo ?? null)).arvore;
    const fora = (opcoes.excluir ?? []).map(c => `:(exclude,literal)${c}`);
    const r = await runGit(wt, ['diff', ...FLAGS_DO_DIFF, ...(opcoes.extra ?? []), ref, arvore, '--', ...(opcoes.pathspec ?? ['.', ':!node_modules']), ...fora]);
    return { ...r, arvore };
}
export const FLAGS_DO_DIFF = Object.freeze(['--text', '--no-ext-diff', '--no-textconv', '--no-color', '--src-prefix=a/', '--dst-prefix=b/']);
const SONDA_DE_BINARIO = 8000;
function primeirosBytes(wt, sha, n = SONDA_DE_BINARIO) {
    return new Promise(resolve => {
        const partes = [];
        let total = 0;
        let fim = false;
        const acabar = () => {
            if (fim)
                return;
            fim = true;
            resolve(Buffer.concat(partes).subarray(0, n));
        };
        let filho;
        try {
            filho = spawn('git', ['cat-file', 'blob', sha], { cwd: wt });
        }
        catch {
            acabar();
            return;
        }
        filho.stdout.on('data', c => {
            partes.push(Buffer.from(c));
            total += c.length;
            if (total >= n) {
                filho.kill('SIGTERM');
                acabar();
            }
        });
        filho.on('error', acabar);
        filho.on('close', acabar);
    });
}
export async function binariosDoDiff(wt, ref, arvore, pathspec = ['.', ':!node_modules']) {
    const r = await runGit(wt, ['diff', '-z', '--numstat', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color', ref, arvore, '--', ...pathspec]);
    if (r.err)
        return [];
    const candidatos = r.stdout.split('\0').map(l => l.split('\t')).filter(p => p.length >= 3 && p[0] === '-' && p[1] === '-').map(p => p.slice(2).join('\t')).filter(Boolean);
    const binarios = [];
    for (const caminho of candidatos) {
        for (const lado of [ref, arvore]) {
            const blob = await runGit(wt, ['rev-parse', '--verify', '-q', `${lado}:${caminho}`]);
            if (blob.err || !blob.stdout.trim())
                continue;
            if ((await primeirosBytes(wt, blob.stdout.trim())).includes(0)) {
                binarios.push(caminho);
                break;
            }
        }
    }
    return binarios;
}
export function fatorDeTimeout() {
    const f = Number(process.env.MOTOR_TIMEOUT_FATOR);
    return Number.isFinite(f) && f > 0 ? f : 1;
}
export async function coletarEvidencias(plano, revisao, wt, dirEvidencias, executar = run, escopo = null) {
    validarPlano(plano);
    const fingerprint = await fingerprintDoTrabalho(wt, escopo);
    const evidencias = new Array(plano.criterios.length);
    const rodarCriterio = async (c, indice) => {
        const e = { criterio: c.id, obrigatorio: c.obrigatorio, estado: 'inconclusivo', comando: [], exitCode: null, sinal: '', timeout: false, duracaoMs: 0, saida: 'sem comando verificavel' };
        if (c.naoAplicavel && !c.obrigatorio) {
            e.estado = 'nao-aplicavel';
            e.saida = c.naoAplicavel;
        }
        else if (c.comando) {
            const inicio = performance.now();
            const cmd = c.comando;
            e.comando = [cmd.binario, ...cmd.argumentos].map(ocultarSegredos);
            try {
                const cwd = dentroDoWorktree(wt, cmd.diretorio);
                const ausente = runnerAusente(cwd, cmd);
                if (ausente) {
                    e.saida = ausente;
                }
                else {
                    const fator = fatorDeTimeout();
                    const limite = Math.round(cmd.timeoutMs * fator);
                    const r = await executar(cmd.binario, cmd.argumentos, { cwd, timeoutMs: limite, aoEstourarTempo: () => { e.timeout = true; } });
                    e.timeout = e.timeout || r.timeout;
                    e.exitCode = r.err ? (typeof r.err.code === 'number' ? r.err.code : null) : 0;
                    e.sinal = r.err?.signal ?? '';
                    e.estado = !r.err && !e.timeout ? 'aprovado' : e.timeout || e.exitCode === null ? 'inconclusivo' : 'reprovado';
                    const saidaTestes = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
                    const semTestes = ehCriterioDeTeste(c) && nenhumTesteRodou(saidaTestes);
                    const ignorados = ehCriterioDeTeste(c) && temTestesIgnorados(saidaTestes);
                    if (semTestes || ignorados) e.estado = 'inconclusivo';
                    const semBinario = e.exitCode === null && /ENOENT/.test(r.err?.message ?? '') ? `binario ausente: ${cmd.binario} nao foi achado (PATH) — instale, ou dispense por escrito no plano` : '';
                    const porTempo = e.timeout ? `inconclusivo por tempo: passou de ${limite} ms (timeoutMs ${cmd.timeoutMs}${fator !== 1 ? ` x MOTOR_TIMEOUT_FATOR ${fator}` : ''}) — sob carga, rode de novo ou suba MOTOR_TIMEOUT_FATOR (ex.: 2)` : '';
                    e.saida = ocultarSegredos([semTestes ? 'o executor informou que nenhum teste rodou' : ignorados ? 'o executor informou testes ignorados' : '', semBinario, r.stdout, r.stderr, r.err?.message ?? '', porTempo].filter(Boolean).join('\n')).slice(-32000);
                }
            }
            catch (erro) {
                e.saida = ocultarSegredos(String(erro && erro.message));
            }
            e.duracaoMs = Math.round(performance.now() - inicio);
        }
        evidencias[indice] = e;
    };
    const paralelas = [];
    const seriais = [];
    for (const [i, c] of plano.criterios.entries())
        (c.paralelo === true ? paralelas : seriais).push([c, i]);
    const teto = Math.max(1, Number(process.env.MOTOR_EVIDENCIA_PARALELA ?? 4));
    for (let i = 0; i < paralelas.length; i += teto) {
        await Promise.all(paralelas.slice(i, i + teto).map(([c, idx]) => rodarCriterio(c, idx)));
    }
    for (const [c, idx] of seriais)
        await rodarCriterio(c, idx);
    if (fingerprint !== await fingerprintDoTrabalho(wt, escopo)) {
        for (const e of evidencias) {
            e.estado = 'inconclusivo';
            e.saida += '\nO trabalho mudou durante a verificacao; execute novamente.';
        }
    }
    const relatorio = {
        versao: 1, tentativa: randomUUID(), plano: plano.id, revisao, fingerprint,
        instante: new Date().toISOString(), evidencias,
        aprovado: evidencias.every(e => !e.obrigatorio || e.estado === 'aprovado'),
    };
    mkdirSync(dirEvidencias, { recursive: true });
    escreverAtomico(join(dirEvidencias, `${plano.id}-${revisao}-${relatorio.tentativa}.json`), JSON.stringify(relatorio, null, 2) + '\n');
    escreverAtomico(arquivoDeEvidencias(dirEvidencias, plano.id, revisao), JSON.stringify(relatorio, null, 2) + '\n');
    return relatorio;
}
export function runnerAusente(cwd, cmd) {
    const bin = String(cmd?.binario ?? '');
    if (!bin.startsWith('./') && !bin.startsWith('../'))
        return '';
    if (existsSync(resolve(cwd, bin)))
        return '';
    return `runner ausente: rode o install (${bin} nao existe em ${cwd}) — a tool continua obrigatoria; sem rodar, a evidencia nao aprova`;
}
export function arquivoDeEvidencias(dirEvidencias, id, revisao) {
    return join(dirEvidencias, `${id}-${revisao}.json`);
}
export function relatorioConsistente(r, p) {
    if (!p?.plano || !Array.isArray(p.plano.criterios) || !r || typeof r.aprovado !== 'boolean' || typeof r.instante !== 'string' || !Number.isFinite(Date.parse(r.instante)) || r.versao !== 1 || r.plano !== p.plano.id || r.revisao !== p.revisao ||
        !/^[a-f0-9]{64}$/.test(String(r.fingerprint)) || !Array.isArray(r.evidencias) ||
        r.evidencias.length !== p.plano.criterios.length || new Set(r.evidencias.map(e => e?.criterio)).size !== r.evidencias.length)
        return false;
    if (r.aprovado !== r.evidencias.every(e => e && (!e.obrigatorio || e.estado === 'aprovado'))) return false;
    return p.plano.criterios.every(c => {
        const e = r.evidencias.find(e => e?.criterio === c.id);
        if (!e || e.obrigatorio !== c.obrigatorio || !['aprovado', 'reprovado', 'inconclusivo', 'nao-aplicavel'].includes(e.estado) ||
            !Array.isArray(e.comando) || !e.comando.every(a => typeof a === 'string') || typeof e.saida !== 'string' ||
            (e.exitCode !== null && !Number.isSafeInteger(e.exitCode)) || typeof e.timeout !== 'boolean' || !Number.isFinite(e.duracaoMs) || e.duracaoMs < 0)
            return false;
        if (e.estado === 'nao-aplicavel')
            return !c.obrigatorio && !!c.naoAplicavel;
        if (e.estado === 'aprovado')
            return !!c.comando && e.exitCode === 0 && !e.timeout && !(ehCriterioDeTeste(c) && (nenhumTesteRodou(e.saida) || temTestesIgnorados(e.saida))) &&
                JSON.stringify(e.comando) === JSON.stringify([c.comando.binario, ...c.comando.argumentos].map(ocultarSegredos));
        return true;
    });
}
export async function evidenciaAtual(dirEvidencias, id, revisao, wt, escopo = null, plano = null) {
    const arquivo = arquivoDeEvidencias(dirEvidencias, id, revisao);
    if (!existsSync(arquivo))
        return false;
    let r;
    try { r = JSON.parse(readFileSync(arquivo, 'utf8')); } catch { return false; }
    if (!plano || plano.id !== id || !relatorioConsistente(r, { plano, revisao })) return false;
    return r.aprovado === true && r.fingerprint === await fingerprintDoTrabalho(wt, escopo);
}
export async function arquivosEntreArvores(wt, de, para) {
    if (!de || !para)
        return null;
    if (de === para)
        return [];
    const r = await runGit(wt, ['diff-tree', '-r', '--name-only', '--no-commit-id', de, para]);
    if (r.err)
        return null;
    return r.stdout.split('\n').map(l => l.trim()).filter(Boolean);
}
