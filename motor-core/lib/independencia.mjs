import { existsSync, readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import { dirname, join, normalize, posix, resolve } from 'node:path';
import { jsoncParaJson } from './texto.mjs';
const LEGIVEL = /\.(?:m[jt]s|c[jt]s|[jt]sx?|vue|svelte|astro)$/i;
const LINGUAGENS = [
    [/\.pyi?$/i, 'Python'], [/\.go$/i, 'Go'], [/\.rs$/i, 'Rust'], [/\.rb$/i, 'Ruby'],
    [/\.php$/i, 'PHP'], [/\.java$/i, 'Java'], [/\.kts?$/i, 'Kotlin'], [/\.swift$/i, 'Swift'],
    [/\.dart$/i, 'Dart'], [/\.exs?$/i, 'Elixir'], [/\.cs$/i, 'C#'], [/\.scala$/i, 'Scala'],
    [/\.(?:c|h|cc|cpp|hpp)$/i, 'C/C++'], [/\.sql$/i, 'SQL'],
    [/\.(?:ya?ml|json|toml|ini|cfg)$/i, 'arquivo de configuracao'],
    [/\.(?:s[ac]ss|less|styl|css)$/i, 'folha de estilo'],
    [/\.mdx?$/i, 'markdown'],
];
export function linguagemDe(caminho) {
    for (const [rx, nome] of LINGUAGENS)
        if (rx.test(caminho))
            return nome;
    return 'formato desconhecido';
}
const ESPECIFICADOR = /(?:^|[\s;{}()])(?:import|export)\s[^'"()]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;{}()])import\s*['"]([^'"]+)['"]|\b(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const EXTENSOES = ['', '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro'];
const INDICES = ['/index.ts', '/index.tsx', '/index.js', '/index.jsx', '/index.mjs', '/index.vue'];
export function legivel(caminho) {
    return LEGIVEL.test(caminho);
}
function posixar(caminho) {
    return caminho.split(/[\\/]/).join('/');
}
export function especificadoresDe(raiz, arquivo) {
    const absoluto = join(raiz, arquivo);
    // Um arquivo ainda não criado não tem imports verificáveis.
    if (!existsSync(absoluto))
        return null;
    let texto;
    try {
        texto = readFileSync(absoluto, 'utf8');
    }
    catch {
        return null;
    }
    if (/\.[cm]?[jt]sx?$/i.test(arquivo)) {
        let arvore;
        try {
            arvore = parse(texto, { sourceType: 'unambiguous', plugins: ['typescript', 'jsx', 'decorators-legacy'] });
        } catch {
            return null;
        }
        const achados = [], pilha = [arvore.program];
        let desconhecido = false;
        const adicionar = no => {
            if (no?.type === 'StringLiteral') achados.push(no.value);
            else if (no?.type === 'TemplateLiteral' && no.expressions.length === 0) achados.push(no.quasis[0].value.cooked);
            else desconhecido = true;
        };
        while (pilha.length) {
            const no = pilha.pop();
            if (!no || typeof no !== 'object') continue;
            if (Array.isArray(no)) { pilha.push(...no); continue; }
            if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(no.type) && no.source) adicionar(no.source);
            if (no.type === 'ImportExpression') adicionar(no.source);
            if (no.type === 'CallExpression' && (no.callee?.type === 'Import' || (no.callee?.type === 'Identifier' && no.callee.name === 'require'))) adicionar(no.arguments?.[0]);
            for (const [chave, valor] of Object.entries(no)) {
                if (!['loc', 'start', 'end', 'comments', 'leadingComments', 'trailingComments', 'innerComments', 'extra'].includes(chave) && valor && typeof valor === 'object') pilha.push(valor);
            }
        }
        return desconhecido ? null : achados;
    }
    const achados = [];
    for (const m of texto.matchAll(ESPECIFICADOR)) {
        const alvo = m[1] ?? m[2] ?? m[3];
        if (alvo)
            achados.push(alvo);
    }
    return achados;
}
export function lerAliasesDoRepo(raiz) {
    const pares = [];
    const problemas = [];
    for (const nome of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) {
        const arquivo = join(raiz, nome);
        if (!existsSync(arquivo)) continue;
        try {
            const cfg = JSON.parse(jsoncParaJson(readFileSync(arquivo, 'utf8')));
            if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('configuração inválida');
            if (cfg.extends !== undefined || cfg.references !== undefined)
                problemas.push(`${nome} usa herança ou referências ainda não resolvidas`);
            const base = cfg.compilerOptions?.baseUrl ?? '.';
            const paths = cfg.compilerOptions?.paths;
            if (typeof base !== 'string' || (paths !== undefined && (!paths || typeof paths !== 'object' || Array.isArray(paths))))
                throw new Error('baseUrl ou paths inválido');
            for (const [padrao, destinos] of Object.entries(paths ?? {})) {
                if (!Array.isArray(destinos) || !destinos.every(d => typeof d === 'string'))
                    throw new Error('destinos de alias inválidos');
                pares.push([padrao, destinos.map(d => posixar(normalize(join(base, d))))]);
            }
        } catch {
            problemas.push(`${nome} não pôde ser interpretado`);
        }
    }
    return { pares, problemas };
}
export function aliasDoRepo(raiz) {
    return lerAliasesDoRepo(raiz).pares;
}
export function resolverTodosEspecificadores(ctx, deArquivo, especificador) {
    const candidatos = [];
    if (especificador.startsWith('.')) {
        candidatos.push(posixar(normalize(posix.join(posixar(dirname(deArquivo)), especificador))));
    }
    else {
        for (const [padrao, destinos] of ctx.alias ?? []) {
            const curinga = padrao.indexOf('*');
            if (curinga === -1) {
                if (especificador === padrao)
                    candidatos.push(...destinos);
                continue;
            }
            const antes = padrao.slice(0, curinga);
            const depois = padrao.slice(curinga + 1);
            if (!especificador.startsWith(antes) || !especificador.endsWith(depois))
                continue;
            const miolo = especificador.slice(antes.length, especificador.length - depois.length);
            for (const destino of destinos)
                candidatos.push(posixar(normalize(destino.replace('*', miolo))));
        }
    }
    const encontrados = new Set();
    for (const base of candidatos) {
        for (const sufixo of [...EXTENSOES, ...INDICES]) {
            const alvo = posixar(base + sufixo);
            if (alvo.startsWith('..'))
                continue;
            if (ctx.previstos?.has(alvo) || existsSync(join(ctx.raiz, alvo)))
                encontrados.add(alvo);
        }
    }
    return [...encontrados];
}
export function resolverEspecificador(ctx, deArquivo, especificador) {
    return resolverTodosEspecificadores(ctx, deArquivo, especificador)[0] ?? null;
}
export function importaDe(ctx, arquivo) {
    const especificadores = especificadoresDe(ctx.raiz, arquivo);
    if (especificadores === null)
        return null;
    const alvos = new Set();
    for (const e of especificadores) {
        for (const alvo of resolverTodosEspecificadores(ctx, arquivo, e))
            alvos.add(alvo);
    }
    return alvos;
}
export function contextoDeIndependencia(raiz, microtasks) {
    const previstos = new Set();
    const porId = new Map();
    for (const m of microtasks ?? []) {
        porId.set(m.id, m);
        for (const a of m.arquivos ?? [])
            previstos.add(posixar(a));
    }
    // Inclui configurações das pastas ancestrais dos arquivos declarados. A união
    // é conservadora: uma dependência possível não deve virar paralelismo.
    const diretorios = new Set(['.']);
    for (const arquivo of previstos) {
        let dir = posix.dirname(arquivo);
        while (dir !== '.' && dir !== '/' && !dir.startsWith('..')) {
            diretorios.add(dir);
            const anterior = posix.dirname(dir);
            if (anterior === dir) break;
            dir = anterior;
        }
    }
    const alias = [], problemasAlias = [];
    for (const dir of diretorios) {
        const resultado = lerAliasesDoRepo(join(raiz, dir));
        alias.push(...resultado.pares.map(([padrao, destinos]) =>
            [padrao, destinos.map(destino => posix.normalize(posix.join(dir, destino)))]));
        problemasAlias.push(...resultado.problemas.map(problema => `${dir}: ${problema}`));
    }
    return { raiz: resolve(raiz), alias, problemasAlias, previstos, porId };
}
function alcancaPor(id, porId, vistos = new Set()) {
    const m = porId.get(id);
    if (!m)
        return vistos;
    for (const dep of m.dependeDe ?? []) {
        if (vistos.has(dep))
            continue;
        vistos.add(dep);
        alcancaPor(dep, porId, vistos);
    }
    return vistos;
}
export function independentes(a, b, ctx) {
    const arqA = (a.arquivos ?? []).map(posixar);
    const arqB = (b.arquivos ?? []).map(posixar);
    if (!arqA.length || !arqB.length) {
        const sem = !arqA.length ? a.id : b.id;
        return { independente: false, motivo: `${sem} nao declara arquivos: sem conjunto nao ha independencia a provar` };
    }
    const comuns = arqA.filter(x => arqB.includes(x));
    if (comuns.length) {
        return { independente: false, motivo: `${a.id} e ${b.id} tocam o mesmo arquivo: ${comuns.join(', ')}` };
    }
    if (ctx.problemasAlias?.length) {
        return { independente: false, motivo: `configuração de aliases inconclusiva: ${ctx.problemasAlias.join('; ')}` };
    }
    const porId = ctx.porId ?? new Map();
    if (alcancaPor(a.id, porId).has(b.id))
        return { independente: false, motivo: `${a.id} depende de ${b.id} no plano` };
    if (alcancaPor(b.id, porId).has(a.id))
        return { independente: false, motivo: `${b.id} depende de ${a.id} no plano` };
    const ilegiveis = [...arqA, ...arqB].filter(x => !legivel(x));
    if (ilegiveis.length) {
        const porLingua = [...new Set(ilegiveis.map(linguagemDe))].join(' e ');
        return { independente: false, motivo: `o motor le import da familia JS/TS (e .vue/.svelte/.astro), nao de ${porLingua}: ${ilegiveis.join(', ')} — sem leitor a onda vira fila, que e o erro barato` };
    }
    const importsDesconhecidos = [];
    for (const [de, alvos, ondeId, outroId] of [[arqA, arqB, a.id, b.id], [arqB, arqA, b.id, a.id]]) {
        for (const arquivo of de) {
            const importa = importaDe(ctx, arquivo);
            if (importa === null) {
                importsDesconhecidos.push(arquivo);
                continue;
            }
            const tocado = alvos.filter(x => importa.has(x));
            if (tocado.length) {
                return { independente: false, motivo: `${arquivo} (de ${ondeId}) importa ${tocado.join(', ')} (de ${outroId})` };
            }
        }
    }
    if (importsDesconhecidos.length)
        return { independente: false, motivo: `nao consegui ler os imports de ${importsDesconhecidos.join(', ')} — fail-closed` };
    return { independente: true, motivo: `arquivos disjuntos, sem dependencia declarada, e nenhum import cruzando entre ${a.id} e ${b.id}` };
}
export function decidirEncadeamento(candidatos, ctx) {
    const porId = new Map();
    const decididos = [];
    let faseAtual = null;
    let daFaseAtual = [];
    let daFaseAnterior = [];
    let nomeDaFaseAnterior = '';
    for (const c of candidatos) {
        if (c.fase !== faseAtual) {
            if (faseAtual !== null && daFaseAtual.length) {
                daFaseAnterior = daFaseAtual;
                nomeDaFaseAnterior = faseAtual;
            }
            faseAtual = c.fase;
            daFaseAtual = [];
        }
        const eu = { id: c.id, fase: c.fase, arquivos: [...(c.arquivos ?? [])], dependeDe: [] };
        const dependentes = [];
        const paralelosA = [];
        for (const irmaoId of daFaseAtual) {
            const veredito = independentes(porId.get(irmaoId), eu, { ...ctx, porId });
            if (veredito.independente)
                paralelosA.push({ id: irmaoId, motivo: veredito.motivo });
            else
                dependentes.push({ id: irmaoId, motivo: veredito.motivo });
        }
        let motivo = '';
        if (dependentes.length) {
            const diretos = dependentes.filter(d => !dependentes.some(outro => outro.id !== d.id && alcancaPor(outro.id, porId).has(d.id)));
            eu.dependeDe = diretos.map(d => d.id);
            motivo = diretos.map(d => d.motivo).join(' | ');
        }
        else if (daFaseAnterior.length) {
            eu.dependeDe = [...daFaseAnterior];
            motivo = `fronteira de fase: ${c.fase} examina o que ${nomeDaFaseAnterior} fez`;
        }
        porId.set(eu.id, eu);
        daFaseAtual.push(eu.id);
        decididos.push({ id: eu.id, fase: c.fase, dependeDe: eu.dependeDe, motivo, paralelosA });
    }
    return decididos;
}
