import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { escreverAtomico } from './evidencias.mjs';
import { homeDoMotor } from './estado.mjs';
import { runGit } from './git.mjs';
import { normalizarTexto } from './texto.mjs';
export const MARCA_DO_APRENDIZADO = /\[\s*(?:→|->|=>)\s*instru[cç][aã]o\s*\]/gi;
const inteiroPositivo = (v, padrao) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : padrao;
};
export const diasDeValidade = () => inteiroPositivo(process.env.MOTOR_APRENDIZADOS_DIAS, 30);
export const maxDeEntradas = () => inteiroPositivo(process.env.MOTOR_APRENDIZADOS_MAX, 8);
export const maxDeCaracteres = () => inteiroPositivo(process.env.MOTOR_APRENDIZADOS_CHARS, 2000);
export function normalizarRemoto(url) {
    let u = String(url ?? '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
    u = u.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    u = u.replace(/^[^@/]+@/, '');
    u = u.replace(/^([^/:]+):(?!\d+(?:\/|$))/, '$1/');
    return u.toLowerCase();
}
export async function namespaceDoCheckout(raiz, env = process.env) {
    const explicito = String(env.MOTOR_APRENDIZADOS_NAMESPACE ?? '').trim();
    if (explicito)
        return { namespace: explicito.toLowerCase(), de: 'MOTOR_APRENDIZADOS_NAMESPACE' };
    const arena = String(raiz).replace(/\\/g, '/').match(/(?:^|\/)(arena-[^/]+)(?:\/|$)/i);
    if (arena)
        return { namespace: arena[1].toLowerCase(), de: 'arena' };
    const comum = await runGit(raiz, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
    const dirComum = comum.err ? '' : comum.stdout.trim().replace(/\\/g, '/');
    const principal = dirComum.endsWith('/.git') ? dirComum.slice(0, -'/.git'.length) : String(raiz).replace(/\\/g, '/');
    const nome = principal.split('/').filter(Boolean).pop() ?? 'repo';
    return { namespace: nome.toLowerCase().replace(/[-_.]?\d{1,3}$/, '') || nome.toLowerCase(), de: 'clone' };
}
export async function chaveDoRepo(raiz) {
    const r = await runGit(raiz, ['config', '--get', 'remote.origin.url']);
    const url = r.err ? '' : r.stdout.trim();
    const { namespace, de } = await namespaceDoCheckout(raiz);
    const repo = url ? normalizarRemoto(url) : `raiz:${raiz}`;
    return { chave: `${repo}#${namespace}`, fonte: url ? 'origin' : 'raiz', namespace, namespaceDe: de };
}
export function arquivoDosAprendizados(chave) {
    const base = homeDoMotor();
    const legivel = chave.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'repo';
    const hash = createHash('sha256').update(chave).digest('hex').slice(0, 8);
    return join(base, 'aprendizados', `${legivel}-${hash}.json`);
}
function lerDocumento(chave) {
    const arquivo = arquivoDosAprendizados(chave);
    const vazio = { versao: 1, repo: chave, sobre: 'Aprendizados promovidos pelo gate do motor ([→ instrução]) para ESTE repositorio. Entram na instrucao de quem escreve nos despachos seguintes, ate o validoAte. Edite a vontade: apague a entrada (ou use "hii aprendizados remover <id>"), ou mude o validoAte.', entradas: [], removidas: [] };
    if (!existsSync(arquivo))
        return { arquivo, doc: vazio };
    try {
        const doc = JSON.parse(readFileSync(arquivo, 'utf8'));
        if (doc?.repo !== chave) throw new Error('identidade do repositório não confere');
        return { arquivo, doc: { ...vazio, ...doc, entradas: Array.isArray(doc.entradas) ? doc.entradas : [], removidas: Array.isArray(doc.removidas) ? doc.removidas : [] } };
    }
    catch (e) {
        throw new Error(`o arquivo de aprendizados ${arquivo} esta ilegivel (${e instanceof Error ? e.message : String(e)}) — corrija o JSON ou apague o arquivo`);
    }
}
function gravarDocumento(arquivo, doc) {
    mkdirSync(dirname(arquivo), { recursive: true });
    escreverAtomico(arquivo, JSON.stringify(doc, null, 2) + '\n');
}
export function extrairPromoviveis(texto) {
    const s = String(texto ?? '');
    const saida = [];
    const marcas = [...s.matchAll(MARCA_DO_APRENDIZADO)];
    for (const [i, m] of marcas.entries()) {
        const inicio = m.index + m[0].length;
        const fim = i + 1 < marcas.length ? marcas[i + 1].index : s.length;
        let trecho = s.slice(inicio, fim);
        const corte = trecho.search(/\s·\s|\[(?:lote|conjunto|qualidade|seguranca|arquitetura|dados|design-system)\b/i);
        if (corte >= 0)
            trecho = trecho.slice(0, corte);
        trecho = trecho.replace(/\s+/g, ' ').trim().replace(/^[:\-–—\s]+/, '').slice(0, 300).trim();
        if (trecho.length >= 10)
            saida.push(trecho);
    }
    return [...new Set(saida)];
}
export async function promover(raiz, p) {
    const textos = (p.textos ?? []).filter(Boolean);
    if (!textos.length)
        return [];
    const { chave } = await chaveDoRepo(raiz);
    const { arquivo, doc } = lerDocumento(chave);
    const agora = p.agora ?? new Date();
    const validoAte = new Date(agora.getTime() + diasDeValidade() * 86400000).toISOString();
    const mexidas = [];
    for (const texto of textos) {
        const norma = normalizarTexto(texto);
        const ja = doc.entradas.find(e => normalizarTexto(e.texto) === norma);
        const origem = { execucao: p.execucao ?? '', data: agora.toISOString(), fonte: p.fonte ?? '', ...(p.criterio ? { criterio: p.criterio } : {}), raiz };
        if (ja) {
            ja.validoAte = validoAte;
            ja.vezes = (ja.vezes ?? 1) + 1;
            ja.ultimaOrigem = origem;
            mexidas.push(ja);
            continue;
        }
        const entrada = { id: createHash('sha256').update(`${chave}\n${norma}`).digest('hex').slice(0, 8), texto, origem, validoAte, vezes: 1 };
        doc.entradas.push(entrada);
        mexidas.push(entrada);
    }
    gravarDocumento(arquivo, doc);
    return mexidas;
}
const vigente = (e, agora) => Number.isFinite(Date.parse(e?.validoAte)) && Date.parse(e.validoAte) > agora.getTime();
const quando = e => Date.parse(e?.ultimaOrigem?.data ?? e?.origem?.data ?? '') || 0;
export async function blocoDosAprendizados(raiz, opcoes = {}) {
    const agora = opcoes.agora ?? new Date();
    const { chave } = await chaveDoRepo(raiz);
    const { arquivo, doc } = lerDocumento(chave);
    const vigentes = doc.entradas.filter(e => vigente(e, agora)).sort((a, b) => quando(b) - quando(a));
    const vencidas = doc.entradas.length - vigentes.length;
    const teto = maxDeCaracteres();
    const cabeca = 'APRENDIZADOS DESTE REPOSITORIO (promovidos pelo gate em execucoes anteriores — padroes que ja reprovaram aqui; siga-os):';
    const escolhidas = [];
    let tamanho = cabeca.length;
    for (const e of vigentes.slice(0, maxDeEntradas())) {
        const linha = `- ${e.texto} (de ${e.origem?.execucao || '?'}, ${String(e.origem?.data ?? '').slice(0, 10)})`;
        if (tamanho + linha.length + 1 > teto)
            break;
        escolhidas.push({ e, linha });
        tamanho += linha.length + 1;
    }
    const cortadas = vigentes.length - escolhidas.length;
    return {
        texto: escolhidas.length ? [cabeca, ...escolhidas.map(x => x.linha)].join('\n') : '',
        entradas: escolhidas.map(x => x.e),
        vencidas,
        cortadas,
        arquivo,
    };
}
export async function listarAprendizados(raiz) {
    const { chave, fonte, namespace, namespaceDe } = await chaveDoRepo(raiz);
    const { arquivo, doc } = lerDocumento(chave);
    const agora = new Date();
    const linhas = [
        `aprendizados de ${chave} (chave pelo ${fonte === 'origin' ? 'remote origin' : 'caminho da raiz: este repositorio nao tem origin'}; espaco "${namespace}" ${namespaceDe === 'arena' ? 'da arena (nao vaza para o clone de trabalho)' : namespaceDe === 'clone' ? 'da familia do clone principal' : 'de MOTOR_APRENDIZADOS_NAMESPACE'})`,
        `arquivo: ${arquivo}${existsSync(arquivo) ? '' : ' (ainda nao existe)'}`,
        `injetados na instrucao de quem escreve: ate ${maxDeEntradas()} vigentes, ${maxDeCaracteres()} caracteres; validade de ${diasDeValidade()} dia(s) a cada promocao`,
        '',
    ];
    if (!doc.entradas.length)
        linhas.push('  nenhum ainda — o gate promove com "[→ instrução] <texto>" no veredito.');
    for (const e of [...doc.entradas].sort((a, b) => quando(b) - quando(a))) {
        linhas.push(`  ${e.id}  ${vigente(e, agora) ? 'vigente' : 'VENCIDO'} ate ${String(e.validoAte).slice(0, 10)}  ${e.vezes ?? 1}x  de ${e.origem?.execucao || '?'} (${String(e.origem?.data ?? '').slice(0, 10)}, ${e.origem?.fonte || '?'})`);
        linhas.push(`      ${e.texto}`);
    }
    linhas.push('', 'remover: hii aprendizados remover <id>   (ou edite o arquivo acima)');
    return linhas.join('\n');
}
export async function removerAprendizado(raiz, id) {
    if (!id)
        throw new Error('uso: hii aprendizados remover <id> (os ids saem em "hii aprendizados")');
    const { chave } = await chaveDoRepo(raiz);
    const { arquivo, doc } = lerDocumento(chave);
    const alvo = doc.entradas.find(e => e.id === id);
    if (!alvo)
        throw new Error(`nao ha aprendizado ${id} neste repositorio (${chave}) — veja "hii aprendizados"`);
    doc.entradas = doc.entradas.filter(e => e.id !== id);
    doc.removidas.push({ id, texto: alvo.texto, em: new Date().toISOString() });
    gravarDocumento(arquivo, doc);
    return `removido: ${id} — ${alvo.texto}\narquivo: ${arquivo}`;
}
