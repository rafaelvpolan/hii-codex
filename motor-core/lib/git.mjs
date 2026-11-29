import { spawn } from 'node:child_process';
const FLAGS_DE_LEITURA = ['--no-optional-locks', '-c', 'core.fsmonitor=false'];
function ambienteDoFilho(extra) {
    const env = extra ? { ...process.env, ...extra } : { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    return env;
}
export function run(binario, argumentos, opcoes = {}) {
    const cwd = opcoes.cwd ?? process.cwd();
    const timeoutMs = opcoes.timeoutMs ?? 120000;
    return new Promise(resolve => {
        const saida = [];
        const erro = [];
        let estourou = false;
        let filho;
        try {
            if (opcoes.conterDescendentes && process.platform !== 'linux') throw new Error('contenção por namespace exige Linux e Bubblewrap');
            const programa = opcoes.conterDescendentes ? 'bwrap' : binario;
            const args = opcoes.conterDescendentes ? ['--unshare-pid', '--die-with-parent', '--bind', '/', '/', '--proc', '/proc', '--', binario, ...argumentos] : [...argumentos];
            filho = spawn(programa, args, { cwd, env: ambienteDoFilho(opcoes.env), detached: process.platform !== 'win32' });
        }
        catch (e) {
            resolve({ stdout: '', stderr: '', bruto: Buffer.alloc(0), timeout: false, err: { code: null, signal: '', message: String(e && e.message) } });
            return;
        }
        const sinalizar = sinal => { try { if (process.platform !== 'win32' && filho.pid) process.kill(-filho.pid, sinal); else filho.kill(sinal); } catch (e) { if (e.code !== 'ESRCH') throw e; } };
        let forcado;
        const relogio = setTimeout(() => {
            estourou = true;
            try { opcoes.aoEstourarTempo?.(); } finally { sinalizar('SIGTERM'); forcado = setTimeout(() => sinalizar('SIGKILL'), 1000); forcado.unref?.(); }
        }, timeoutMs);
        filho.stdout?.on('data', c => saida.push(Buffer.from(c)));
        filho.stderr?.on('data', c => erro.push(Buffer.from(c)));
        filho.on('error', e => {
            clearTimeout(relogio);
            clearTimeout(forcado);
            resolve({ stdout: '', stderr: '', bruto: Buffer.alloc(0), timeout: estourou, err: { code: null, signal: '', message: String(e && e.message) } });
        });
        filho.on('close', (code, signal) => {
            clearTimeout(relogio);
            clearTimeout(forcado);
            sinalizar('SIGKILL');
            const bruto = Buffer.concat(saida);
            const ok = code === 0 && !signal && !estourou;
            resolve({
                stdout: bruto.toString('utf8'),
                stderr: Buffer.concat(erro).toString('utf8'),
                bruto,
                timeout: estourou,
                err: ok ? null : { code: typeof code === 'number' ? code : null, signal: signal ?? '', message: estourou ? 'timeout' : `exit=${code ?? 'null'}${signal ? ` sinal=${signal}` : ''}` },
            });
        });
    });
}
export function runGit(cwd, argumentos, env) {
    return run('git', [...FLAGS_DE_LEITURA, ...argumentos], { cwd, timeoutMs: 120000, env });
}
export function refDaBase(estado) {
    return estado.baseRef || (estado.baseLocal ? estado.base : `origin/${estado.base}`);
}
export async function temOrigem(raiz) {
    const r = await runGit(raiz, ['remote', 'get-url', 'origin']);
    return !r.err && !!r.stdout.trim();
}
export async function mergeBaseComOrigem(raiz, base) {
    const local = !(await temOrigem(raiz));
    const r = await runGit(raiz, ['merge-base', 'HEAD', local ? `refs/heads/${base}` : `origin/${base}`]);
    const sha = r.err ? '' : r.stdout.trim();
    if (/^[a-f0-9]{40,64}$/.test(sha))
        return { sha, motivo: '', ...(local ? { local: true } : {}) };
    const motivo = (r.stderr || r.err?.message || 'sem ancestral comum').trim().split('\n')[0] || 'sem ancestral comum';
    return { sha: '', motivo: local ? `sem remote: base local ${base} — ${motivo}` : motivo, ...(local ? { local: true } : {}) };
}
export async function raizDoRepo(cwd) {
    const r = await runGit(cwd, ['rev-parse', '--show-toplevel']);
    if (r.err)
        throw new Error(`nao estou dentro de um repositorio git (${cwd})`);
    return r.stdout.trim();
}
export async function nomeDoRepo(wt) {
    const r = await runGit(wt, ['remote', 'get-url', 'origin']);
    const url = r.err ? '' : r.stdout.trim();
    const m = url.match(/[:/]([^/\s:]+)\/([^/\s]+?)(?:\.git)?$/);
    if (m)
        return `${m[1]}/${m[2]}`;
    return `local/${wt.split(/[\\/]/).filter(Boolean).pop() ?? 'repo'}`;
}
export async function baseDoRepo(wt) {
    const simbolico = await runGit(wt, ['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD']);
    if (!simbolico.err && simbolico.stdout.trim())
        return simbolico.stdout.trim().replace('refs/remotes/origin/', '');
    for (const nome of ['master', 'main']) {
        const existe = await runGit(wt, ['rev-parse', '--verify', `origin/${nome}`]);
        if (!existe.err)
            return nome;
    }
    if (!(await temOrigem(wt))) {
        for (const nome of ['master', 'main']) {
            const existe = await runGit(wt, ['rev-parse', '--verify', '-q', `refs/heads/${nome}`]);
            if (!existe.err)
                return nome;
        }
    }
    return 'master';
}
export async function ramoEmpilhado(raiz, base, local = false) {
    const refBase = local ? `refs/heads/${base}` : `origin/${base}`;
    const cabeca = await runGit(raiz, ['rev-parse', '--verify', '-q', 'HEAD']);
    if (cabeca.err)
        return null;
    const head = cabeca.stdout.trim();
    const lista = await runGit(raiz, ['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads']);
    if (lista.err)
        return null;
    let melhor = null;
    for (const linha of lista.stdout.split('\n')) {
        const [ramo, sha] = linha.trim().split(' ');
        if (!ramo || !sha || ramo === base || sha === head)
            continue;
        if ((await runGit(raiz, ['merge-base', '--is-ancestor', sha, 'HEAD'])).err)
            continue;
        if (!(await runGit(raiz, ['merge-base', '--is-ancestor', sha, refBase])).err)
            continue;
        const n = await runGit(raiz, ['rev-list', '--count', `${refBase}..${sha}`]);
        const commits = n.err ? 0 : Number(n.stdout.trim()) || 0;
        if (commits > 0 && (!melhor || commits > melhor.commits))
            melhor = { ramo, sha, commits };
    }
    return melhor;
}
