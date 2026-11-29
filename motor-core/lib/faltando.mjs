import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { legivel, resolverEspecificador } from './independencia.mjs';
const IMPORTACAO = /(?:^|[\s;{}()])import\s+(?!type\s*['"])([^'";]*?)\s+from\s*['"]([^'"]+)['"]/g;
const REEXPORTACAO = /(?:^|[\s;{}()])export\s+([^'";]*?)\s+from\s*['"]([^'"]+)['"]/g;
const EXPORTA_NOMEADO = /(?:^|[\s;}])export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|type|interface|enum|abstract\s+class)\s+([A-Za-z_$][\w$]*)/g;
const EXPORTA_CHAVES = /(?:^|[\s;}])export\s*\{([^}]*)\}/g;
const EXPORTA_DEFAULT = /(?:^|[\s;}])export\s+default\b/;
const EXPORTA_ESTRELA = /(?:^|[\s;}])export\s*\*/;
function ler(raiz, arquivo) {
    const caminho = join(raiz, arquivo);
    if (!existsSync(caminho))
        return null;
    try {
        return readFileSync(caminho, 'utf8');
    }
    catch {
        return null;
    }
}
export function exportacoesDe(raiz, arquivo) {
    const texto = ler(raiz, arquivo);
    if (texto === null)
        return { nomes: new Set(), temDefault: false, opaco: true, existe: false };
    if (/\.vue$/i.test(arquivo))
        return { nomes: new Set(), temDefault: true, opaco: true, existe: true };
    const nomes = new Set();
    for (const m of texto.matchAll(EXPORTA_NOMEADO))
        nomes.add(m[1]);
    for (const m of texto.matchAll(EXPORTA_CHAVES)) {
        for (const parte of m[1].split(',')) {
            const limpo = parte.trim().replace(/^type\s+/, '');
            if (!limpo)
                continue;
            const apelido = limpo.split(/\s+as\s+/);
            nomes.add((apelido[1] ?? apelido[0]).trim());
        }
    }
    nomes.delete('default');
    return { nomes, temDefault: EXPORTA_DEFAULT.test(texto), opaco: EXPORTA_ESTRELA.test(texto), existe: true };
}
function nomesDaClausula(clausula) {
    const bruto = clausula.trim().replace(/^type\s+/, '');
    if (/^\*\s+as\s+/.test(bruto))
        return { namespace: true, nomes: [], temDefault: false };
    const chaves = bruto.match(/\{([^}]*)\}/);
    const nomes = [];
    if (chaves) {
        for (const parte of chaves[1].split(',')) {
            const limpo = parte.trim().replace(/^type\s+/, '');
            if (!limpo)
                continue;
            nomes.push(limpo.split(/\s+as\s+/)[0].trim());
        }
    }
    const antes = bruto.split('{')[0].replace(/,\s*$/, '').trim();
    return { namespace: false, nomes, temDefault: !!antes && !antes.startsWith('*') };
}
export function importacoesDe(raiz, arquivo) {
    const texto = ler(raiz, arquivo);
    if (texto === null)
        return null;
    const achados = [];
    for (const [padrao, tipo] of [[IMPORTACAO, 'import'], [REEXPORTACAO, 'export']]) {
        for (const m of texto.matchAll(padrao)) {
            const clausula = nomesDaClausula(m[1]);
            achados.push({ tipo, especificador: m[2], ...clausula });
        }
    }
    return achados;
}
export function guardaDeCodigoFaltando(raiz, microtasks) {
    const achados = [];
    const avisos = [];
    const previstos = new Set();
    for (const m of microtasks)
        for (const a of m.arquivos ?? [])
            previstos.add(a);
    const ctx = { raiz, alias: [], previstos: new Set() };
    const exportadoPor = new Map();
    for (const m of microtasks) {
        for (const arquivo of m.arquivos ?? []) {
            if (!legivel(arquivo))
                continue;
            const exp = exportacoesDe(raiz, arquivo);
            if (!exp.existe) {
                achados.push({ tipo: 'arquivo-prometido-que-nao-existe', onde: arquivo, detalhe: `${m.id} declarou ${arquivo} no plano e ele nao esta no worktree consolidado` });
                continue;
            }
            if (exp.opaco)
                avisos.push(`${arquivo}: reexporta com * ou e .vue — a lista de exports nao e afirmavel, entao nao foi conferida`);
            for (const nome of exp.nomes) {
                if (!exportadoPor.has(nome))
                    exportadoPor.set(nome, new Map());
                if (!exportadoPor.get(nome).has(m.id))
                    exportadoPor.get(nome).set(m.id, arquivo);
            }
        }
    }
    for (const [nome, porMicrotask] of exportadoPor) {
        if (porMicrotask.size < 2)
            continue;
        const onde = [...porMicrotask].map(([id, arquivo]) => `${id} (${arquivo})`).join(' e ');
        achados.push({ tipo: 'export-duplicado-na-onda', onde: nome, detalhe: `${nome} foi exportado por ${onde} — duas microtasks da mesma onda criaram o mesmo nome` });
    }
    for (const m of microtasks) {
        for (const arquivo of m.arquivos ?? []) {
            if (!legivel(arquivo))
                continue;
            const imports = importacoesDe(raiz, arquivo);
            if (imports === null)
                continue;
            for (const imp of imports) {
                if (!imp.especificador.startsWith('.'))
                    continue;
                const alvo = resolverEspecificador(ctx, arquivo, imp.especificador);
                if (!alvo) {
                    achados.push({ tipo: 'import-sem-destino', onde: `${arquivo} (de ${m.id})`, detalhe: `importa "${imp.especificador}" e nao existe arquivo nesse caminho` });
                    continue;
                }
                if (imp.namespace)
                    continue;
                const exp = exportacoesDe(raiz, alvo);
                if (exp.opaco)
                    continue;
                if (imp.temDefault && !exp.temDefault) {
                    achados.push({ tipo: 'default-que-nao-existe', onde: `${arquivo} (de ${m.id})`, detalhe: `importa o default de ${alvo}, que nao exporta default` });
                }
                for (const nome of imp.nomes) {
                    if (exp.nomes.has(nome))
                        continue;
                    achados.push({ tipo: 'simbolo-que-nao-existe', onde: `${arquivo} (de ${m.id})`, detalhe: `importa { ${nome} } de ${alvo}, que exporta ${exp.nomes.size ? [...exp.nomes].join(', ') : 'nada nomeado'}` });
                }
            }
        }
    }
    return { achados, avisos };
}
export function relatarCodigoFaltando(r) {
    if (!r.achados.length) {
        return [`guarda de codigo faltando: limpa${r.avisos.length ? ` (${r.avisos.length} aviso(s))` : ''}`, ...r.avisos.map(a => `  aviso: ${a}`)].join('\n');
    }
    return [
        `guarda de codigo faltando: ${r.achados.length} achado(s) — a onda integrou mas o resultado nao fecha`,
        ...r.achados.map(a => `  [${a.tipo}] ${a.onde}\n    ${a.detalhe}`),
        ...r.avisos.map(a => `  aviso: ${a}`),
    ].join('\n');
}
