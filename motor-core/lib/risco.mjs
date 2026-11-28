import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contemTrecho, normalizarTexto } from './texto.mjs';
import { blocoDosRequisitos } from './requisitos.mjs';
import { faltasDosContratos, problemaDosContratos } from './contratos.mjs';
import { pacoteComFront } from './despacho.mjs';
import { blocoDasDecisoesDoDono } from './decisoes-do-dono.mjs';
const RAIZ_DO_MOTOR = dirname(dirname(fileURLToPath(import.meta.url)));
function lerJson(caminho) {
    try {
        return JSON.parse(readFileSync(caminho, 'utf8'));
    }
    catch {
        return null;
    }
}
export function textosDoMotor(raiz = '') {
    const cadeias = [process.env.MOTOR_CADEIA_FILE || join(RAIZ_DO_MOTOR, 'config', 'cadeia.json'), ...(raiz ? [join(raiz, '.motor', 'cadeia.json')] : [])];
    const elencos = [process.env.MOTOR_ELENCO_FILE || join(RAIZ_DO_MOTOR, 'config', 'especialistas.json'), ...(raiz ? [join(raiz, '.motor', 'especialistas.json')] : [])];
    const textos = new Set();
    const rotulos = [];
    const areas = [];
    for (const c of cadeias) {
        for (const f of lerJson(c)?.fases ?? []) {
            if (f?.instrucao)
                textos.add(normalizarTexto(f.instrucao));
            if (f?.rotulo)
                rotulos.push(f.rotulo);
        }
    }
    for (const e of elencos) {
        for (const s of lerJson(e)?.especialistas ?? []) {
            if (s?.instrucao)
                textos.add(normalizarTexto(s.instrucao));
            if (s?.area)
                areas.push(s.area);
        }
    }
    for (const r of rotulos)
        for (const a of areas)
            textos.add(normalizarTexto(`${r}: ${a}`));
    textos.delete('');
    return textos;
}
const doPlanejador = (textos, doMotor) => textos.filter(t => t && !doMotor.has(normalizarTexto(t)));
export function textosDoPlanejador(plano, raiz = '') {
    const microtasks = plano?.microtasks ?? [];
    return [plano?.objetivo, ...doPlanejador(microtasks.flatMap(m => [m.titulo, m.instrucao]), textosDoMotor(raiz))].filter(Boolean);
}
export const PALAVRAS_INEQUIVOCAS = Object.freeze([
    'bullmq',
    'cron', 'crons', 'cronjob', 'cronjobs',
    'mutex',
    'retry', 'retries', 'retentativa', 'retentativas', 'backoff',
    'concurrency', 'concurrent', 'race condition',
    'idempotencia', 'idempotente', 'idempotentes', 'idempotency', 'idempotent',
    'marca d agua', 'marcas d agua', 'watermark', 'watermarks',
]);
export const PALAVRAS_AMBIGUAS = Object.freeze([
    'fila', 'filas', 'queue', 'queues',
    'job', 'jobs',
    'trava', 'travas', 'lock', 'locks',
    'cache', 'caches',
    'transacao', 'transacoes', 'transacional', 'transaction', 'transactions',
    'concorrencia', 'concorrente', 'concorrentes',
]);
export const COORDENACAO_INEQUIVOCA = Object.freeze([
    'abort', 'abortcontroller', 'abort signal', 'semaforo', 'semaforos', 'semaphore', 'semaphores',
    'coalescing', 'request coalescing', 'single flight', 'singleflight',
]);
export const COORDENACAO_AMBIGUA = Object.freeze(['cancelamento', 'cancelamentos', 'vaga', 'vagas', 'invalidacao', 'invalidacoes']);
export const PALAVRAS_DE_RISCO = Object.freeze([...PALAVRAS_INEQUIVOCAS, ...PALAVRAS_AMBIGUAS]);
export const ARQUIVOS_DE_RISCO = Object.freeze(new Set([
    'queue', 'queues', 'processor', 'processors', 'scheduler', 'schedulers',
    'cron', 'crons', 'lock', 'locks', 'cache', 'caches', 'bullmq', 'mutex', 'watermark', 'watermarks',
]));
const EXTENSAO_DE_FRONT = /\.(?:tsx|jsx|vue|svelte|astro|css|scss|sass|less|styl|html?)$/i;
const PASTA_DE_FRONT = /(?:^|\/)(?:components?|screens|layouts|widgets|styles|design-system|storybook)\//;
const PASTA_GENERICA = /(?:^|\/)(?:pages|views?|hooks|ui)\//;
const HOOK_DO_FRONT = /(?:^|\/)use[A-Z][^/]*\.[jt]s$/;
export function arquivoDeFront(caminho, ctx = {}) {
    const a = String(caminho ?? '');
    if (EXTENSAO_DE_FRONT.test(a) || PASTA_DE_FRONT.test(a))
        return true;
    if (!PASTA_GENERICA.test(a) && !HOOK_DO_FRONT.test(a))
        return false;
    if (ctx.raiz)
        return pacoteComFront(ctx.raiz, a, ctx.cache ?? new Map());
    return HOOK_DO_FRONT.test(a);
}
export function arquivoDeBackend(caminho, ctx = {}) {
    return !!String(caminho ?? '') && !NEUTRO.test(String(caminho)) && !arquivoDeFront(caminho, ctx);
}
const NEUTRO = /(?:^|\/)(?:package(?:-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|[^/]+\.(?:md|mdx|txt|rst))$/i;
export function tokensDoCaminho(caminho) {
    return String(caminho ?? '')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .split(/[^A-Za-z0-9]+/)
        .filter(Boolean)
        .map(t => t.toLowerCase());
}
const ARQUIVO_CITADO = /[\w@./-]*[\w-]\.(?:tsx?|jsx?|mjs|cjs|php|py|go|rs|rb|java|kts?|swift|dart|vue|svelte|json|ya?ml|toml|sql|sh|mdx?|txt|s?css|html?|prisma|tf|xml|gradle|cs)\b/gi;
export const semArquivosCitados = t => String(t ?? '').replace(ARQUIVO_CITADO, ' ');
export function gatilhoDeRisco(p) { return riscoDoTrabalho(p); }
export function riscoDoTrabalho({ textos = [], arquivos = [], raiz = '' } = {}) {
    const motivos = [];
    const ctx = { raiz, cache: new Map() };
    const comContexto = !arquivos.length || arquivos.some(a => arquivoDeBackend(a, ctx));
    for (const cru of textos) {
        const t = semArquivosCitados(cru);
        const achadas = [...PALAVRAS_INEQUIVOCAS, ...COORDENACAO_INEQUIVOCA, ...(comContexto ? [...PALAVRAS_AMBIGUAS, ...COORDENACAO_AMBIGUA] : [])].filter(p => contemTrecho(t, p));
        for (const achada of achadas)
            motivos.push(`"${achada}" no texto`);
    }
    let porArquivo = false;
    for (const a of arquivos) {
        if (arquivoDeFront(a, ctx))
            continue;
        const token = tokensDoCaminho(a).find(x => ARQUIVOS_DE_RISCO.has(x));
        if (token) {
            motivos.push(`arquivo ${a} (${token})`);
            porArquivo = true;
        }
    }
    const unicos = [...new Set(motivos)];
    return { ativo: unicos.length > 0, motivos: unicos, porArquivo };
}
export function gatilhoDoPlano(plano, opcoes = {}) {
    const microtasks = plano?.microtasks ?? [];
    return riscoDoTrabalho({
        textos: [plano?.objetivo, ...doPlanejador(microtasks.flatMap(m => [m.titulo, m.instrucao]), textosDoMotor(opcoes.raiz))],
        arquivos: microtasks.flatMap(m => m.arquivos ?? []),
        raiz: opcoes.raiz ?? '',
    });
}
export function gatilhoDaMicrotask(m, plano, opcoes = {}) {
    const doPlano = plano ? gatilhoDoPlano(plano, opcoes) : { ativo: false, motivos: [], porArquivo: false };
    const proprio = riscoDoTrabalho({
        textos: [plano?.objetivo, ...doPlanejador([m?.titulo, m?.instrucao], textosDoMotor(opcoes.raiz))],
        arquivos: m?.arquivos ?? [],
        raiz: opcoes.raiz ?? '',
    });
    const motivos = [...new Set([...proprio.motivos, ...(doPlano.porArquivo ? doPlano.motivos : [])])];
    return { ativo: motivos.length > 0, motivos };
}
export const CAMPOS_DA_CORRIDA = Object.freeze(['estado', 'evento', 'desfecho', 'mudancaSePerde', 'teste']);
export const CAMPOS_DA_GARANTIA = Object.freeze(['garantia', 'onde', 'teste']);
const preenchido = v => typeof v === 'string' && v.trim().length > 0;
const caminhoRelativo = v => preenchido(v) && !/^[/\\]|^[a-z]:/i.test(v) && !String(v).split(/[/\\]/).includes('..');
export function garantiasDaBase(plano) {
    return (Array.isArray(plano?.garantias) ? plano.garantias : [])
        .map((g, indice) => ({ indice, garantia: g?.garantia, teste: g?.teste, arquivo: g?.arquivo }))
        .filter(g => caminhoRelativo(g.arquivo));
}
export function problemaDasGarantiasDaBase(plano, raiz) {
    for (const g of garantiasDaBase(plano)) {
        let texto = null;
        try {
            texto = readFileSync(join(raiz, g.arquivo), 'utf8');
        }
        catch { }
        if (texto === null)
            return { campo: `garantias[${g.indice}].arquivo`, mensagem: `${g.arquivo} nao existe na arvore — "arquivo" aponta um teste que JA existe na base; teste novo fica sem "arquivo" (o Provar o escreve)` };
        if (!temTesteChamado(texto, g.teste))
            return { campo: `garantias[${g.indice}].teste`, mensagem: `"${g.teste}" nao esta em ${g.arquivo} — o nome tem de ser o do teste que ja existe ali (no titulo de test/it/describe ou no def test_)` };
    }
    return null;
}
export function problemaDasTabelas(plano) {
    if (plano?.corridas !== undefined) {
        if (!Array.isArray(plano.corridas))
            return { campo: 'corridas', mensagem: 'lista de linhas { estado, evento, desfecho, mudancaSePerde, teste }' };
        for (const [i, l] of plano.corridas.entries()) {
            if (!l || typeof l !== 'object')
                return { campo: `corridas[${i}]`, mensagem: 'linha precisa ser objeto' };
            for (const c of CAMPOS_DA_CORRIDA)
                if (!preenchido(l[c]))
                    return { campo: `corridas[${i}].${c}`, mensagem: c === 'mudancaSePerde' ? 'obrigatorio: "nao — <o que segura a mudanca>" ou "sim — <por que e aceitavel>"' : 'obrigatorio' };
            if (!/^(?:nao|sim) \S/.test(normalizarTexto(l.mudancaSePerde)))
                return { campo: `corridas[${i}].mudancaSePerde`, mensagem: 'comece por "nao" ou "sim" e diga por que ("nao — o job adia com moveToDelayed")' };
        }
    }
    if (plano?.garantias !== undefined) {
        if (!Array.isArray(plano.garantias))
            return { campo: 'garantias', mensagem: 'lista de { garantia, onde, teste }' };
        for (const [i, g] of plano.garantias.entries()) {
            if (!g || typeof g !== 'object')
                return { campo: `garantias[${i}]`, mensagem: 'item precisa ser objeto' };
            for (const c of CAMPOS_DA_GARANTIA)
                if (!preenchido(g[c]))
                    return { campo: `garantias[${i}].${c}`, mensagem: 'obrigatorio' };
            if (g.arquivo !== undefined && !caminhoRelativo(g.arquivo))
                return { campo: `garantias[${i}].arquivo`, mensagem: 'caminho do teste que ja existe na base, relativo a raiz do repo (sem "/" no comeco nem "..")' };
        }
    }
    if (plano?.semGarantias !== undefined && !preenchido(plano.semGarantias))
        return { campo: 'semGarantias', mensagem: 'justifique' };
    if (plano?.semCorridas !== undefined && !preenchido(plano.semCorridas))
        return { campo: 'semCorridas', mensagem: 'justifique (por que nenhum estado x evento perde a mudanca)' };
    return problemaDosContratos(plano);
}
export function faltasDasTabelas(plano, opcoes = {}) {
    const gatilho = gatilhoDoPlano(plano, { raiz: opcoes.raiz });
    const faltas = [];
    const avisos = [];
    const semCorridas = Array.isArray(plano.corridas) && !plano.corridas.length && preenchido(plano.semCorridas);
    if (gatilho.ativo && !(Array.isArray(plano.corridas) && plano.corridas.length) && !semCorridas) {
        faltas.push(`tabela de corridas: o plano toca ${gatilho.motivos.slice(0, 4).join('; ')} — falta "corridas" (estado x evento -> desfecho esperado, com "mudancaSePerde" e o "teste" que cobre cada linha), que o projetista do Desenhar produz — ou "corridas": [] com "semCorridas": "<por que nao ha corrida>"`);
    }
    if (opcoes.fasesAnteriores) {
        const garantias = [];
        if (!Array.isArray(plano.garantias)) {
            garantias.push('garantias da base: a base tem fases anteriores — falta "garantias" (rotas, respostas, codigos HTTP, chaves de cache, contratos que a mudanca toca, cada um com o "teste" de nao-regressao), ou "garantias": [] com "semGarantias": "<por que nao toca nenhuma>"');
        }
        else if (!plano.garantias.length && !preenchido(plano.semGarantias)) {
            garantias.push('garantias da base: "garantias" vazia exige "semGarantias": "<por que a mudanca nao toca garantia nenhuma da base>"');
        }
        ;
        (opcoes.garantiasObrigatorias ? faltas : avisos).push(...garantias);
    }
    faltas.push(...faltasDosContratos(plano, opcoes.contrato).faltas);
    return { faltas, avisos, gatilho };
}
const COMENTARIO_DE_BLOCO = /\/\*[\s\S]*?\*\//g;
const COMENTARIO_DE_LINHA = /^\s*(?:\/\/|#).*$/gm;
const TITULO_DE_CHAMADA = /\b(?:test|it|describe|suite|context|specify|Run)(?:\s*\.\s*(?:only|skip|todo|concurrent|failing|each\s*\([^)]*\)))*\s*\(\s*(['"`])((?:\\.|(?!\1)[\s\S])*?)\1/g;
const TITULO_DO_PYTEST = /^\s*(?:async\s+)?def\s+(test_\w+)/gm;
export function titulosDeTeste(texto) {
    const limpo = String(texto ?? '').replace(COMENTARIO_DE_BLOCO, ' ').replace(COMENTARIO_DE_LINHA, '');
    return [
        ...[...limpo.matchAll(TITULO_DE_CHAMADA)].map(m => m[2]),
        ...[...limpo.matchAll(TITULO_DO_PYTEST)].map(m => m[1]),
    ];
}
export function temTesteChamado(texto, nome) {
    return titulosDeTeste(texto).some(t => contemTrecho(t, nome));
}
export function linhasSemTeste(plano, textoDosTestes, textoDoArquivo = null) {
    const falta = [];
    const titulos = titulosDeTeste(textoDosTestes);
    const tem = (nome, lista = titulos) => lista.some(t => contemTrecho(t, nome));
    for (const [i, l] of (Array.isArray(plano?.corridas) ? plano.corridas : []).entries()) {
        if (!tem(l?.teste))
            falta.push(`corridas[${i}] "${l?.teste}"`);
    }
    for (const [i, g] of (Array.isArray(plano?.garantias) ? plano.garantias : []).entries()) {
        const daBase = textoDoArquivo && caminhoRelativo(g?.arquivo);
        if (!tem(g?.teste, daBase ? titulosDeTeste(textoDoArquivo(g.arquivo)) : titulos))
            falta.push(`garantias[${i}] "${g?.teste}"${daBase ? ` (em ${g.arquivo})` : ''}`);
    }
    for (const [i, c] of (Array.isArray(plano?.contratos) ? plano.contratos : []).entries()) {
        if (!tem(c?.teste))
            falta.push(`contratos[${i}] "${c?.teste}"`);
    }
    return falta;
}
export function dicaDaGarantiaDaBase(faltando) {
    return faltando.some(f => /^garantias\[\d+\] "[^"]*"$/.test(f))
        ? ' — garantia cujo teste JA existe na base: aponte-o no plano com "arquivo" (caminho do teste); o motor confere que ele existe e passa, sem teste novo nem vermelho'
        : '';
}
export function temTabelas(plano) {
    return (Array.isArray(plano?.corridas) && plano.corridas.length > 0) || (Array.isArray(plano?.garantias) && plano.garantias.length > 0) ||
        (Array.isArray(plano?.contratos) && plano.contratos.length > 0);
}
export function blocoDasTabelas(plano, para = 'construir') {
    return [blocoDasTabelasDoMotor(plano, para), blocoDosRequisitos(plano, para)].filter(Boolean).join('\n\n');
}
function blocoDasTabelasDoMotor(plano, para) {
    const corridas = Array.isArray(plano?.corridas) ? plano.corridas : [];
    const garantias = Array.isArray(plano?.garantias) ? plano.garantias : [];
    const decisoes = blocoDasDecisoesDoDono(plano);
    if (!corridas.length && !garantias.length && !plano?.semGarantias && !plano?.semCorridas)
        return decisoes;
    const pedido = {
        provar: `Escreva UM teste por linha, com o nome exato do campo "teste" no titulo do teste (o motor confere pelo nome).${garantias.some(g => caminhoRelativo(g?.arquivo)) ? ' A garantia marcada "teste da base" JA tem teste: nao a duplique — o motor confere que ele existe e passa.' : ''}`,
        construir: 'O codigo precisa sustentar cada desfecho; nenhuma linha com "nao" pode perder a mudanca.',
        juiz: 'Confira CADA linha contra o codigo: desfecho que o codigo nao sustenta, ou mudanca que se perde onde a tabela diz "nao", e achado de correcao (c-concorrencia); garantia da base quebrada e c-regressao-base.',
        desenhar: 'Estas tabelas sao a REVISAO ATUAL do plano. Confira cada linha contra o codigo e contra o seu corte: linha errada, corrida que falta ou garantia da base que a mudanca quebra e achado de correcao com a classe entre colchetes; tabela coerente, diga "Contrato ok".',
    }[para];
    return [
        ...(decisoes ? [decisoes, ''] : []),
        ...(corridas.length ? [
            'TABELA DE CORRIDAS DO PLANO (estado x evento -> desfecho esperado; "a mudanca se perde?"):',
            ...corridas.map((l, i) => `  ${i + 1}. estado: ${l.estado} | evento: ${l.evento} | desfecho: ${l.desfecho} | a mudanca se perde? ${l.mudancaSePerde} | teste: "${l.teste}"`),
        ] : plano?.semCorridas ? [`TABELA DE CORRIDAS: nenhuma corrida, segundo o plano — ${plano.semCorridas}`] : []),
        ...(garantias.length ? [
            'GARANTIAS DA BASE QUE A MUDANCA TOCA (cada uma com teste de nao-regressao):',
            ...garantias.map((g, i) => `  ${i + 1}. ${g.garantia} (onde: ${g.onde}) | ${caminhoRelativo(g.arquivo) ? `teste da base (ja existe): "${g.teste}" em ${g.arquivo}` : `teste: "${g.teste}"`}`),
        ] : plano?.semGarantias ? [`GARANTIAS DA BASE: nenhuma tocada, segundo o plano — ${plano.semGarantias}`] : []),
        pedido,
    ].join('\n');
}
