const SEM_ESCRITA = /(?:^|\/)(?:node_modules|dist|build|built|target|\.next|\.venv|site-packages|vendor)\//;
export function subprojetosDoPlano(plano) {
    const saida = new Set();
    for (const m of plano?.microtasks ?? []) {
        for (const a of m?.arquivos ?? []) {
            const limpo = String(a).replace(/^\.\//, '');
            const barra = limpo.indexOf('/');
            if (barra > 0)
                saida.add(limpo.slice(0, barra));
        }
    }
    return [...saida].sort();
}
export function arquivosDaRaizDoPlano(plano) {
    const saida = new Set();
    for (const m of plano?.microtasks ?? []) {
        for (const a of m?.arquivos ?? []) {
            const limpo = String(a).replace(/^\.\//, '');
            if (limpo && !limpo.includes('/'))
                saida.add(limpo);
        }
    }
    return [...saida].sort();
}
export function foraDosSubprojetos(arquivos, subprojetos, previstosNaRaiz = []) {
    if (!subprojetos.length)
        return [];
    const dentro = new Set(subprojetos);
    const daRaiz = new Set(previstosNaRaiz);
    return [...new Set(arquivos.map(a => String(a).replace(/^\.\//, '')))].filter(a => {
        if (SEM_ESCRITA.test(a))
            return true;
        const barra = a.indexOf('/');
        if (barra < 0)
            return !daRaiz.has(a);
        return barra === 0 || !dentro.has(a.slice(0, barra));
    });
}
export function notaDoEscopoDaEntrega(fora, subprojetos) {
    if (!subprojetos.length)
        return '';
    return `ESCOPO DA ENTREGA: escreva so em ${subprojetos.map(s => `${s}/`).join(', ')}.${fora.length ? ` O veredito cita ${fora.join(', ')}, que fica FORA da entrega: nao e seu — se o achado so se corrige ali, relate isso em vez de escrever.` : ''}`;
}
export function conferirTetoDeArquivos(arquivos, cfg) {
    if (!Array.isArray(arquivos) || !cfg || !Number.isSafeInteger(cfg.teto) || cfg.teto < 1 || typeof cfg.declarado !== 'boolean') throw new Error('configuracao de teto de arquivos invalida');
    const total = new Set(arquivos.map(a => String(a).replace(/^\.\//, ''))).size;
    const excede = total > cfg.teto;
    const informativo = !cfg.declarado;
    const linha = excede
        ? informativo
            ? `INFORMATIVO: a entrega tem ${total} arquivo(s), acima de ${cfg.teto} (o repositorio nao declara maxArquivosPorEntrega em .motor/perfil.json; ${cfg.teto} e a referencia de PR revisavel)`
            : `TETO DE ARQUIVOS EXCEDIDO: ${total} arquivo(s) contra o teto de ${cfg.teto} por PR (.motor/perfil.json, maxArquivosPorEntrega) — fatie a entrega antes do commit`
        : '';
    return { excede, informativo, total, teto: cfg.teto, linha };
}
const IMPORT_RELATIVO = /(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)(['"])(\.{1,2}\/[^'"]*)\1/gm;
const EH_TESTE = /\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\//;
function resolverRelativo(dir, rel) {
    const partes = `${dir}/${rel}`.split('/');
    const saida = [];
    for (const p of partes) {
        if (!p || p === '.')
            continue;
        if (p === '..')
            saida.pop();
        else
            saida.push(p);
    }
    return saida.join('/');
}
export function sugerirCorteDaEntrega(arquivos, ler, teto) {
    const lista = [...new Set(arquivos.map(a => String(a).replace(/^\.\//, '')))].sort();
    if (!lista.length || !(teto > 0))
        return [];
    const conjunto = new Set(lista);
    const acha = (dir, rel) => [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}.js`, `${rel}.mjs`, `${rel}/index.ts`, `${rel}/index.js`].map(r => resolverRelativo(dir, r)).find(c => conjunto.has(c));
    const usa = new Map(lista.map(a => [a, new Set()]));
    for (const a of lista) {
        const dir = a.includes('/') ? a.slice(0, a.lastIndexOf('/')) : '';
        let texto = '';
        try {
            texto = ler(a) ?? '';
        }
        catch {
            texto = '';
        }
        for (const m of texto.matchAll(IMPORT_RELATIVO)) {
            const alvo = acha(dir, m[2]);
            if (alvo && alvo !== a)
                usa.get(a).add(alvo);
        }
    }
    const nivel = new Map();
    const medir = (a, pilha = new Set()) => {
        if (nivel.has(a))
            return nivel.get(a);
        if (pilha.has(a))
            return 0;
        pilha.add(a);
        let n = 0;
        for (const d of usa.get(a))
            n = Math.max(n, medir(d, pilha) + 1);
        pilha.delete(a);
        nivel.set(a, n);
        return n;
    };
    for (const a of lista)
        medir(a);
    const ordenados = [...lista].sort((x, y) => (nivel.get(x) + (EH_TESTE.test(x) ? 0.5 : 0)) - (nivel.get(y) + (EH_TESTE.test(y) ? 0.5 : 0)) || x.localeCompare(y));
    const fatias = [];
    for (let i = 0; i < ordenados.length; i += teto)
        fatias.push({ n: fatias.length + 1, arquivos: ordenados.slice(i, i + teto) });
    return fatias;
}
export function linhasDoTeto(conf, fatias) {
    if (!conf.excede)
        return [];
    return [
        conf.linha,
        ...(fatias.length > 1 ? [`  sugestao de corte por dependencia (${fatias.length} fatias, a dependencia antes de quem a usa; o spec com o arquivo dele):`, ...fatias.map(f => `    ${f.n}. ${f.arquivos.length} arquivo(s): ${f.arquivos.slice(0, 4).join(', ')}${f.arquivos.length > 4 ? ` e mais ${f.arquivos.length - 4}` : ''}`)] : []),
    ];
}
