import { mkdtempSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { runGit } from './git.mjs';
const postosCriados = new Set();
const ID_VALIDO = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
const IDENTIDADE = {
    GIT_AUTHOR_NAME: 'motor', GIT_AUTHOR_EMAIL: 'motor@local',
    GIT_COMMITTER_NAME: 'motor', GIT_COMMITTER_EMAIL: 'motor@local',
};
function exigirOk(r, o_que) {
    if (r.err)
        throw new Error(`${o_que}: ${r.err.message}${r.stderr ? ` — ${r.stderr.trim().split('\n')[0]}` : ''}`);
    return r.stdout.trim();
}
export async function ancorarOnda(raiz) {
    const indice = join(tmpdir(), `motor-ancora-${process.pid}-${randomUUID()}`);
    const comIndice = args => runGit(raiz, args, { ...IDENTIDADE, GIT_INDEX_FILE: indice });
    try {
        const lido = await comIndice(['read-tree', 'HEAD']);
        if (lido.err && !/unknown revision|not a valid object name|ambiguous argument/i.test(`${lido.err.message} ${lido.stderr}`)) {
            throw new Error(`nao consegui ler HEAD para ancorar a onda: ${lido.err.message}`);
        }
        exigirOk(await comIndice(['add', '-A']), 'nao consegui indexar o worktree para ancorar a onda');
        const arvore = exigirOk(await comIndice(['write-tree']), 'nao consegui calcular a arvore da ancora');
        const pai = await runGit(raiz, ['rev-parse', '--verify', 'HEAD']);
        const argumentos = ['commit-tree', arvore, '-m', 'ancora de onda do motor'];
        if (!pai.err)
            argumentos.push('-p', pai.stdout.trim());
        return exigirOk(await runGit(raiz, argumentos, IDENTIDADE), 'nao consegui criar a ancora da onda');
    }
    finally {
        rmSync(indice, { force: true });
    }
}
export function pastaDaOnda(execucaoId) {
    if (typeof execucaoId !== 'string' || !ID_VALIDO.test(execucaoId))
        throw new Error('identificador de execucao invalido');
    return join(tmpdir(), `motor-onda-${execucaoId}`);
}
export async function abrirIsolamento(raiz, execucaoId, ids, ancora) {
    if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !ID_VALIDO.test(id)) || new Set(ids).size !== ids.length)
        throw new Error('identificadores de microtask invalidos ou duplicados');
    const pasta = mkdtempSync(`${pastaDaOnda(execucaoId)}-`);
    const postos = [];
    try {
        for (const id of [...ids, '_consolidacao']) {
            const dir = join(pasta, id.replace(/[^\w.-]/g, '_'));
            exigirOk(await runGit(raiz, ['worktree', 'add', '--detach', '--quiet', dir, ancora], IDENTIDADE), `nao consegui abrir o worktree de ${id}`);
            postosCriados.add(dir);
            postos.push({ id, dir });
        }
    }
    catch (e) {
        await limparIsolamento(raiz, postos);
        try {
            rmdirSync(pasta);
        }
        catch { }
        throw e;
    }
    const consolidacao = postos.pop();
    return { pasta, ancora, postos, consolidacao };
}
export async function limparIsolamento(raiz, postos) {
    const pastas = new Set();
    for (const p of postos) {
        if (!postosCriados.has(p.dir))
            throw new Error('worktree nao pertence a este processo');
        exigirOk(await runGit(raiz, ['worktree', 'remove', '--force', p.dir]), `nao consegui remover worktree de ${p.id}`);
        postosCriados.delete(p.dir);
        pastas.add(join(p.dir, '..'));
    }
    for (const pasta of pastas) {
        try {
            rmdirSync(pasta);
        }
        catch { }
    }
}
export async function pedacoDaMicrotask(posto, ancora) {
    exigirOk(await runGit(posto.dir, ['add', '-A']), `nao consegui indexar o worktree de ${posto.id}`);
    const r = await runGit(posto.dir, ['diff', '--cached', '--binary', ancora]);
    if (r.err)
        throw new Error(`nao consegui ler o que ${posto.id} produziu: ${r.err.message}`);
    return { id: posto.id, patch: r.stdout, vazio: !r.stdout.trim() };
}
async function aplicar(dir, patch, rotulo, conferir) {
    const arquivo = join(tmpdir(), `motor-patch-${process.pid}-${randomUUID()}.diff`);
    writeFileSync(arquivo, patch);
    try {
        if (conferir) {
            const conferido = await runGit(dir, ['apply', '--check', '--binary', arquivo]);
            if (conferido.err)
                return { ok: false, saida: (conferido.stderr || conferido.err.message).trim(), rotulo };
        }
        const r = await runGit(dir, ['apply', '--binary', arquivo]);
        if (r.err)
            return { ok: false, saida: (r.stderr || r.err.message).trim(), rotulo };
        return { ok: true, saida: '', rotulo };
    }
    finally {
        rmSync(arquivo, { force: true });
    }
}
export async function integrarOnda(raiz, isolamento, pedacos) {
    const cons = isolamento.consolidacao.dir;
    const aplicados = [];
    for (const pedaco of pedacos) {
        if (pedaco.vazio)
            continue;
        const r = await aplicar(cons, pedaco.patch, pedaco.id, true);
        if (!r.ok) {
            return {
                ok: false,
                culpado: pedaco.id,
                conflitaCom: aplicados,
                motivo: aplicados.length
                    ? `o pedaco de ${pedaco.id} nao encaixa depois de ${aplicados.join(', ')}: ${r.saida}`
                    : `o pedaco de ${pedaco.id} nao encaixa na ancora da onda: ${r.saida}`,
            };
        }
        aplicados.push(pedaco.id);
    }
    if (!aplicados.length)
        return { ok: true, aplicados: [], combinado: '', motivo: 'a onda nao produziu mudanca nenhuma' };
    exigirOk(await runGit(cons, ['add', '-A']), 'nao consegui indexar a consolidacao');
    const combinado = await runGit(cons, ['diff', '--cached', '--binary', isolamento.ancora]);
    if (combinado.err)
        throw new Error(`nao consegui ler a consolidacao da onda: ${combinado.err.message}`);
    const escrito = await aplicar(raiz, combinado.stdout, 'consolidacao', true);
    if (!escrito.ok) {
        return { ok: false, culpado: 'worktree principal', conflitaCom: aplicados, motivo: `a onda integrou no isolamento mas nao no worktree principal — ele mudou desde a ancora: ${escrito.saida}` };
    }
    return { ok: true, aplicados, combinado: combinado.stdout, motivo: `${aplicados.length} pedaco(s) integrados na ordem do plano` };
}
export function custoDoIsolamento(raiz, quantas) {
    const temPacote = existsSync(join(raiz, 'package.json'));
    const partes = [`${quantas} worktree(s) + 1 de consolidacao`];
    if (temPacote)
        partes.push(`${quantas} instalacao(oes) de dependencia (node_modules nao e herdado)`);
    partes.push('cache de build frio em cada worktree');
    return partes.join(' · ');
}
