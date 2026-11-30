import { classesDeCorrecao, idsDeCorrecao, normalizarId } from './zambot.mjs';
export const LIMIAR_DOS_TERMOS = 0.4;
export const MINIMO_DE_TERMOS = 2;
const TAMANHO_DO_TRECHO = 900;
const EXTENSOES = 'tsx?|jsx?|mjs|cjs|php|py|go|rs|java|kt|rb|sql|json|ya?ml|vue|svelte|s?css|md';
export function arquivosNoTexto(texto) {
    const rx = new RegExp(`[\\w@.\\/-]*?([\\w@-]+(?:\\.[\\w-]+)*\\.(?:${EXTENSOES}))(?![\\w-])`, 'gi');
    return [...new Set([...String(texto ?? '').matchAll(rx)].map(m => m[1].toLowerCase()))];
}
const COMUNS = new Set(['null', 'undefined', 'true', 'false', 'this', 'async', 'await', 'return', 'const', 'void', 'http', 'https', 'json', 'html', 'todo', 'node_modules']);
const ARQUIVO = new RegExp(`\\.(?:${EXTENSOES})$`, 'i');
export function termosDistintivos(texto) {
    const termos = new Set();
    for (const m of String(texto ?? '').matchAll(/[A-Za-z_$][\w$]*(?:[.\-/][\w$]+)*/g)) {
        const t = m[0];
        const codigo = /[a-z][A-Z]/.test(t) || /_/.test(t) || /^[A-Z][A-Z0-9]{3,}$/.test(t) || (/[-.]/.test(t) && t.length >= 6 && /[a-z]/i.test(t));
        if (!codigo)
            continue;
        const n = t.toLowerCase().replace(/[.,;:]+$/, '');
        if (n.length < 4 || COMUNS.has(n) || ARQUIVO.test(n) || /^[cm]-[a-z-]+$/.test(n))
            continue;
        termos.add(n);
    }
    return [...termos];
}
const emComum = (a, b) => a.filter(x => b.includes(x)).length;
let classesEmCache = { chave: null, classes: [] };
function classesDeCorrecaoNormalizadas() {
    const chave = process.env.MOTOR_CRITERIOS_FILE ?? '';
    if (classesEmCache.chave !== chave)
        classesEmCache = { chave, classes: classesDeCorrecao().map(normalizarId) };
    return classesEmCache.classes;
}
export function mesmaFamilia(a, b) {
    const x = normalizarId(a);
    const y = normalizarId(b);
    if (x === y)
        return true;
    const correcao = classesDeCorrecaoNormalizadas();
    return correcao.includes(x) && correcao.includes(y);
}
export function mesmoAchado(a, b) {
    if (!a || !b || !mesmaFamilia(a.classe, b.classe))
        return false;
    const fa = a.arquivos ?? [];
    const fb = b.arquivos ?? [];
    if (fa.length || fb.length) {
        if (!fa.length || !fb.length || !emComum(fa, fb))
            return false;
    }
    const ta = a.termos ?? [];
    const tb = b.termos ?? [];
    if (!ta.length || !tb.length)
        return true;
    const comum = emComum(ta, tb);
    return comum >= MINIMO_DE_TERMOS && comum / Math.min(ta.length, tb.length) >= LIMIAR_DOS_TERMOS;
}
export function assinaturaDoAchado(a) {
    return { classe: a.classe, arquivos: [...(a.arquivos ?? [])], termos: [...(a.termos ?? [])], trecho: String(a.trecho ?? '').slice(0, 300) };
}
const veredictoDe = v => String(v ?? '').trim().toUpperCase();
function trechosPorColchete(reason, classes) {
    const s = String(reason ?? '');
    const marcas = [...s.matchAll(/\[\s*(c[-_][^\]\s]{1,40})\s*\]/gi)]
        .map(m => ({ id: normalizarId(m[1]), ini: m.index, fim: m.index + m[0].length }))
        .filter(m => classes.includes(m.id));
    const trechos = [];
    for (const [i, m] of marcas.entries()) {
        if (i > 0 && m.ini - marcas[i - 1].fim <= 3) {
            trechos.at(-1).ids.push(m.id);
            continue;
        }
        const proxima = marcas.slice(i + 1).find(x => x.ini - m.fim > 3);
        const fim = Math.min(proxima ? proxima.ini : s.length, m.fim + TAMANHO_DO_TRECHO);
        trechos.push({ ids: [m.id], texto: s.slice(m.fim, fim) });
    }
    return trechos;
}
export function achadosDoVeredito(veredito, classes = classesDeCorrecao()) {
    const validas = classes.map(normalizarId);
    const fontes = veredito?.porLente?.length ? veredito.porLente : [veredito ?? {}];
    const achados = [];
    for (const f of fontes) {
        const contados = idsDeCorrecao({ verdict: f.verdict, reason: f.reason, criterio: f.criterio }, validas);
        if (!contados.length)
            continue;
        const severidade = 'alta';
        const vereditoOriginal = veredictoDe(f.verdict);
        const lente = f.lente ?? 'gate';
        const porColchete = trechosPorColchete(f.reason, contados);
        const cobertos = new Set();
        for (const t of porColchete) {
            for (const id of t.ids) {
                cobertos.add(id);
                achados.push({ classe: id, lente, severidade, vereditoOriginal, trecho: t.texto.replace(/\s+/g, ' ').trim().slice(0, TAMANHO_DO_TRECHO), arquivos: arquivosNoTexto(t.texto), termos: termosDistintivos(t.texto) });
            }
        }
        for (const id of contados.filter(id => !cobertos.has(id))) {
            const texto = String(f.reason ?? '');
            achados.push({ classe: id, lente, severidade, vereditoOriginal, trecho: texto.replace(/\s+/g, ' ').trim().slice(0, TAMANHO_DO_TRECHO), arquivos: arquivosNoTexto(texto), termos: termosDistintivos(texto) });
        }
    }
    if (veredito?.porLente?.length) {
        const jaVistos = new Set(achados.map(a => a.classe));
        for (const id of idsDeCorrecao({ verdict: veredito.verdict, criterio: veredito.criterio }, validas).filter(id => !jaVistos.has(id))) {
            achados.push({ classe: id, lente: 'gate', severidade: 'alta', vereditoOriginal: veredictoDe(veredito.verdict), trecho: '', arquivos: [], termos: [] });
        }
    }
    return achados;
}
export function achadosDaRodada(rodada) {
    if (Array.isArray(rodada?.achados)) {
        const correcoes = classesDeCorrecaoNormalizadas();
        return rodada.achados.map(a => {
            if (!a || !correcoes.includes(normalizarId(a.classe))) return a;
            const inconsistenciaClasse = a.severidade !== 'alta' || !!a.observacao;
            return { ...a, severidade: 'alta', ...(a.severidade !== 'alta' ? { severidadeOriginal: a.severidade ?? null } : {}), ...(inconsistenciaClasse ? { inconsistenciaClasse: true } : {}) };
        });
    }
    return (rodada?.correcao ?? []).map(c => ({ classe: c, lente: 'gate', severidade: 'alta', vereditoOriginal: veredictoDe(rodada.verdict), trecho: String(rodada.reason ?? '').slice(0, 300), arquivos: [], termos: [] }));
}
export const achadoEfetivo = a => !a.decidido && (!a.observacao || a.inconsistenciaClasse === true || classesDeCorrecaoNormalizadas().includes(normalizarId(a.classe)));
export function valvulaDoAchadoAberto(env = process.env) {
    const valor = String(env.MOTOR_ACHADO_ABERTO_OK ?? '').trim();
    if (!valor || valor === '0')
        return null;
    if (valor === '1')
        return { tudo: true, termos: [], valor };
    const termos = valor.split(/[,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
    return termos.length ? { tudo: false, termos, valor } : null;
}
export function achadoAceitoPelaValvula(a, env = process.env) {
    const v = valvulaDoAchadoAberto(env);
    if (!v)
        return false;
    if (v.tudo)
        return true;
    const campos = [a?.classe, ...(a?.arquivos ?? []), ...(a?.termos ?? []), a?.trecho].filter(Boolean).map(s => String(s).toLowerCase());
    return v.termos.some(t => campos.some(c => c.includes(t)));
}
export function todosAceitosPelaValvula(achados, env = process.env) {
    const v = valvulaDoAchadoAberto(env);
    if (!v)
        return false;
    if (!achados.length)
        return v.tudo;
    return achados.every(a => achadoAceitoPelaValvula(a, env));
}
export function linhaDoAchado(a) {
    const onde = a.arquivos?.length ? ` (${a.arquivos.slice(0, 3).join(', ')})` : '';
    return `[${a.classe}]${onde} ${String(a.trecho ?? '').slice(0, 160)}`.trim();
}
