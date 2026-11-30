import { despacharCodex } from '../../lib/codex.mjs';
export { tempoLimiteDoAgente } from '../../lib/codex.mjs';
import { existsSync, lstatSync, realpathSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { pacoteDe } from './vizinhanca.mjs';
import { FONTE_DA_BIBLIOTECA } from './zambot.mjs';
import { INSTRUCAO_DAS_OPERACOES } from './operacoes-de-arquivo.mjs';
const POLITICA_DE_BANCO = readFileSync(new URL('../config/politica-de-banco.md', import.meta.url), 'utf8').trim();
if (!POLITICA_DE_BANCO) throw new Error('politica de banco vazia');
const NIVEIS_DO_NODE_MODULES = 2;
const MARCA = randomBytes(4).toString('hex');
const INICIO_DO_CONTRATO = `=== CONTRATO DO REPOSITORIO [m:${MARCA}] ===`;
const FIM_DO_CONTRATO = `=== FIM DO CONTRATO [m:${MARCA}] ===`;
function dolarPositivo(v) {
    const n = Number(v);
    return v !== undefined && v !== null && v !== '' && Number.isFinite(n) && n > 0 ? n : null;
}
export function arredondarTeto(n) {
    if (!Number.isFinite(n) || n <= 0)
        return 0;
    return Math.ceil(Number((n * 1e4).toFixed(6))) / 1e4;
}
export function tetoDoAmbiente() {
    return dolarPositivo(process.env.MOTOR_AGENTE_TETO_USD);
}
export function blocoDoContrato(texto) {
    return texto ? `${INICIO_DO_CONTRATO}\n${texto}\n${FIM_DO_CONTRATO}` : '';
}
export function nodeModulesForaDaArvore(raiz) {
    if (!raiz || !existsSync(raiz))
        return [];
    let real = '';
    try {
        real = realpathSync(raiz);
    }
    catch {
        return [];
    }
    const achados = [];
    const visitar = (dir, nivel) => {
        const nm = join(dir, 'node_modules');
        try {
            if (lstatSync(nm).isSymbolicLink()) {
                const alvo = realpathSync(nm);
                if (alvo !== real && !alvo.startsWith(`${real}${sep}`))
                    achados.push({ link: relative(raiz, nm), alvo });
            }
        }
        catch { }
        if (nivel >= NIVEIS_DO_NODE_MODULES)
            return;
        let filhos = [];
        try {
            filhos = readdirSync(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const f of filhos)
            if (f.isDirectory() && !f.name.startsWith('.') && f.name !== 'node_modules')
                visitar(join(dir, f.name), nivel + 1);
    };
    visitar(raiz, 0);
    return achados.sort((a, b) => a.link.localeCompare(b.link));
}
export function comandoDeInstalacao(raiz, pacote) {
    const ha = nome => existsSync(join(raiz, pacote, nome)) || existsSync(join(raiz, nome));
    if (ha('pnpm-lock.yaml'))
        return 'pnpm install --frozen-lockfile --ignore-scripts';
    if (ha('yarn.lock'))
        return 'yarn install --frozen-lockfile --ignore-scripts';
    if (ha('bun.lockb') || ha('bun.lock'))
        return 'bun install --frozen-lockfile --ignore-scripts';
    return 'npm ci --ignore-scripts';
}
const argumentoDoShell = valor => `'${String(valor).replace(/'/g, `'"'"'`)}'`;
export function avisoDoNodeModulesFora(n, raiz) {
    if (!raiz || typeof n?.link !== 'string' || isAbsolute(n.link) || n.link.split(/[\\/]/).includes('..') || basename(n.link) !== 'node_modules')
        throw new Error('link de node_modules invalido');
    const base = realpathSync(resolve(raiz)), link = resolve(base, n.link), rel = relative(base, link);
    if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error('link fora da arvore');
    let atual = base;
    const partes = rel.split(sep);
    for (let i = 0; i < partes.length; i++) {
        atual = join(atual, partes[i]);
        const st = lstatSync(atual);
        if (i === partes.length - 1 ? !st.isSymbolicLink() : st.isSymbolicLink() || !st.isDirectory())
            throw new Error('link de node_modules nao corresponde ao diagnostico');
    }
    const pacote = dirname(rel);
    const onde = pacote === '.' ? base : join(base, pacote);
    return `E-245: ${n.link} e symlink para ${n.alvo}, fora da worktree — o acesso ao alvo depende da politica de sandbox configurada. Para quem escreve ler: rm -- ${argumentoDoShell(link)} && (cd -- ${argumentoDoShell(onde)} && ${comandoDeInstalacao(base, pacote === '.' ? '' : pacote)})`;
}
export function dirsDoConsumidorFora(origens) {
    const dirs = new Set();
    for (const o of Object.values(origens ?? {})) {
        if (o?.tipo !== 'checkout' || !o.checkout || !o.caminho)
            continue;
        const pacote = pacoteDe(o.checkout, o.caminho);
        if (pacote !== '.')
            dirs.add(join(o.checkout, pacote));
    }
    return [...dirs].filter(d => existsSync(d)).sort();
}
export function promptDoEspecialista(p) {
    let base = '';
    if (p.base !== undefined && p.base !== null) {
        if (typeof p.base === 'string') base = p.base;
        else if (typeof p.base === 'object' && !Array.isArray(p.base) && typeof p.base.texto === 'string' &&
            Array.isArray(p.base.avisos) && p.base.avisos.every(a => typeof a === 'string')) {
            base = p.base.texto;
            if (p.base.avisos.length) base += `\nAVISOS DA BASE: ${p.base.avisos.join('; ')}`;
        } else throw new TypeError('base do especialista inválida');
    }
    const criterios = p.criterios.map(c => `- ${c.id}: ${c.descricao}`).join('\n');
    return [
        `Voce e ${p.spec.nome}, especialista em ${p.spec.area}.`,
        p.spec.instrucao,
        '',
        `OBJETIVO DA ENTREGA: ${p.objetivo}`,
        '',
        `SUA TAREFA (${p.microtask.id}): ${p.microtask.titulo}`,
        p.microtask.instrucao,
        '',
        `ARQUIVOS PREVISTOS: ${p.microtask.arquivos.join(', ') || 'inspecione o projeto e fique no escopo da tarefa'}`,
        '',
        `Esta entrega sera verificada por comando, nao por relato. Os validadores sao:\n${criterios}`,
        '',
        p.contrato ? `\n${blocoDoContrato(p.contrato)}\n` : '',
        base ? `\n${base}\n` : '',
        p.tabelas ? `\n${p.tabelas}\n` : '',
        p.aprendizados ? `\n${p.aprendizados}\n` : '',
        p.spec.escopo === 'read-only' ? '' : FONTE_DA_BIBLIOTECA,
        p.spec.escopo === 'read-only' ? '' : INSTRUCAO_DAS_OPERACOES,
        p.spec.skills?.length ? `\nESTE REPOSITORIO TEM SKILL PROPRIA PARA ISTO: rode ${p.spec.skills.map(s => '$' + s).join(' e ')} sobre o que voce alterou, e siga o que ela mandar. Se a skill nao existir neste ambiente ("Unknown skill"), siga sem ela e diga isso no resumo. Nao rode verificacao de suite: quem roda comando e o motor.` : '',
        p.reparo ? `\nA VOLTA ANTERIOR FOI REPROVADA (${p.reparo.origem}):\n${p.reparo.motivo}\nCorrija exatamente isso, sem quebrar o resto nem desfazer o que ja estava certo.\n` : '',
        p.spec.escopo === 'read-only'
            ? 'Voce NAO edita: devolva o achado/mapa, curto, com arquivo e linha.'
            : 'Voce NAO roda comando de verificacao: quem roda e o motor, depois. Edite o codigo e pare. Nao commite.',
        'Escreva em portugues do Brasil.',
        'Termine com um resumo de 1 a 3 linhas do que mudou.',
    ].join('\n');
}
export function despacharEspecialista(req) {
    const prompt = `${req.prompt ?? ''}\n\n<politica-de-banco>\n${POLITICA_DE_BANCO}\n</politica-de-banco>`;
    return despacharCodex({ ...req, prompt });
}
