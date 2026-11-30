// Abertura de execução com base imutável; não despacha nem aprova plano.
import { existsSync, mkdirSync, realpathSync, rmSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { arvoreDoIndice, escreverAtomico } from './evidencias.mjs';
import { baseDoRepo, mergeBaseComOrigem, nomeDoRepo, raizDoRepo, ramoEmpilhado, runGit } from './git.mjs';
import { dirDaExecucao, dirDoRepo, fixarAtual, novaExecucao, salvarExecucao } from './estado.mjs';
import { lerChave } from './chave-humana.mjs';

// Resolve o ancestral existente para detectar diretórios redirecionados por symlink.
function destinoReal(caminho) {
    let atual = resolve(caminho), resto = [];
    while (!existsSync(atual)) {
        const pai = dirname(atual);
        if (pai === atual) throw new Error('não foi possível resolver diretório de estado');
        resto.unshift(atual.slice(pai.length + (pai.endsWith('/') ? 0 : 1))); atual = pai;
    }
    return resolve(realpathSync(atual), ...resto);
}
function exigirEstadoFora(raiz) {
    const rel = relative(realpathSync(raiz), destinoReal(dirDoRepo(raiz)));
    if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\')))
        throw new Error('diretório de estado do motor deve ficar fora do checkout');
}
export async function abrirExecucaoCodex(cwd, objetivo, sobre = '') {
    if (typeof objetivo !== 'string' || !objetivo.trim()) throw new Error('objetivo obrigatório');
    if (typeof sobre !== 'string' || sobre.startsWith('-') || /[\r\n\0]/.test(sobre)) throw new Error('base inválida');
    const raiz = realpathSync(await raizDoRepo(cwd)); exigirEstadoFora(raiz);
    const head = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
    if (head.err) throw new Error('abertura exige HEAD com commit');
    const headNaAbertura = head.stdout.trim();
    const ramoResultado = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const ramo = ramoResultado.err ? null : ramoResultado.stdout.trim();
    const base = await baseDoRepo(raiz);
    let baseRef, baseOrigem, baseLocal = false;
    if (sobre === ':indice') { baseRef = await arvoreDoIndice(raiz); baseOrigem = 'indice'; }
    else if (sobre) {
        const r = await runGit(raiz, ['rev-parse', '--verify', '--end-of-options', `${sobre}^{commit}`]);
        if (r.err) throw new Error('base solicitada não é um commit');
        baseRef = r.stdout.trim();
        if ((await runGit(raiz, ['merge-base', '--is-ancestor', baseRef, headNaAbertura])).err) throw new Error('base solicitada não é ancestral do HEAD');
        baseOrigem = 'commit';
    } else {
        const mb = await mergeBaseComOrigem(raiz, base);
        if (!mb.sha) throw new Error(`não foi possível fixar merge-base: ${mb.motivo}`);
        baseRef = mb.sha; baseOrigem = 'merge-base'; baseLocal = !!mb.local;
    }
    if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(baseRef)) throw new Error('base Git inválida');
    const empilhado = !sobre ? await ramoEmpilhado(raiz, base, baseLocal) : null;
    const headAtual = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
    if (headAtual.err || headAtual.stdout.trim() !== headNaAbertura) throw new Error('HEAD mudou durante a abertura');
    if (baseOrigem === 'indice' && await arvoreDoIndice(raiz) !== baseRef) throw new Error('índice mudou durante a abertura');
    const ramoDepois = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    if ((ramoDepois.err ? null : ramoDepois.stdout.trim()) !== ramo) throw new Error('ramo mudou durante a abertura');
    const chave = lerChave();
    const id = `exec-${randomUUID()}`, dir = dirDaExecucao(raiz, id);
    const estado = novaExecucao({ id, repoRaiz: raiz, repo: await nomeDoRepo(raiz), base, objetivo: objetivo.trim() });
    const avisos = [];
    if (ramo === base) avisos.push(`checkout está no ramo base ${base}; crie ramo de trabalho antes de implementar`);
    if (empilhado) avisos.push(`HEAD inclui ${empilhado.commits} commit(s) do ramo ${empilhado.ramo}; confirme a base desta fatia`);
    Object.assign(estado, { baseRef, baseOrigem, baseLocal, headNaAbertura, ramo, empilhado, avisos });
    if (chave) estado.chaveDoAval = { id: chave.id, publica: chave.publica, sal: chave.sal, verificador: chave.verificador, N: chave.N, r: chave.r, p: chave.p };
    mkdirSync(dirDoRepo(raiz), { recursive: true, mode: 0o700 });
    exigirEstadoFora(raiz);
    mkdirSync(dir, { recursive: false, mode: 0o700 });
    try {
        escreverAtomico(join(dir, 'pedido.md'), `# ${id}\n\n${estado.objetivo}\n`);
        salvarExecucao(dir, estado);
        fixarAtual(raiz, id);
    } catch (e) { rmSync(dir, { recursive: true, force: true }); throw e; }
    return { id, raiz, baseRef, baseOrigem, headNaAbertura, ramo, empilhado, avisos, status: estado.status };
}
