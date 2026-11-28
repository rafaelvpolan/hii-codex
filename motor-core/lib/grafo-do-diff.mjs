import { existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { aliasDoRepo, especificadoresDe, legivel, resolverEspecificador } from './independencia.mjs';
function tsconfigMaisPerto(raiz, arquivo) {
    let dir = posix.dirname(arquivo);
    for (;;) {
        const rel = dir === '.' ? '' : dir;
        for (const nome of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json'])
            if (existsSync(join(raiz, rel, nome)))
                return rel;
        if (!rel)
            return null;
        dir = posix.dirname(dir);
    }
}
export function grafoDoDiff(raiz, arquivos) {
    const conjunto = new Set(arquivos);
    const aliasPorDir = new Map();
    const aliasDe = dirTs => {
        if (dirTs === null)
            return [];
        if (!aliasPorDir.has(dirTs)) {
            const pares = aliasDoRepo(join(raiz, dirTs)).map(([padrao, destinos]) => [padrao, destinos.map(d => (dirTs ? posix.join(dirTs, d) : d))]);
            aliasPorDir.set(dirTs, pares);
        }
        return aliasPorDir.get(dirTs);
    };
    const arestas = [];
    const vistas = new Set();
    for (const a of arquivos) {
        if (!legivel(a))
            continue;
        const especificadores = especificadoresDe(raiz, a);
        if (!especificadores)
            continue;
        const ctx = { raiz, alias: aliasDe(tsconfigMaisPerto(raiz, a)), previstos: conjunto };
        for (const e of especificadores) {
            const alvo = resolverEspecificador(ctx, a, e);
            if (!alvo || alvo === a || !conjunto.has(alvo))
                continue;
            const chave = `${a}\n${alvo}`;
            if (vistas.has(chave))
                continue;
            vistas.add(chave);
            arestas.push([a, alvo]);
        }
    }
    return { arestas };
}
export function vizinhosDe(arestas) {
    const v = new Map();
    for (const [a, b] of arestas ?? []) {
        if (!v.has(a))
            v.set(a, new Set());
        if (!v.has(b))
            v.set(b, new Set());
        v.get(a).add(b);
        v.get(b).add(a);
    }
    return v;
}
