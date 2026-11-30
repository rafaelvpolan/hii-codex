import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { RAIZ_MOTOR } from './estado.mjs';
import { arvoreDoTrabalho, diffContraArvore } from './evidencias.mjs';
import { decidirEspecs, lerElenco } from './despacho.mjs';
import { contextoDeIndependencia, decidirEncadeamento } from './independencia.mjs';
import { riscoDoTrabalho } from './risco.mjs';
import { gatilhoDeContrato } from './contratos.mjs';
import { faseDispensada } from './modo-execucao.mjs';
import { recomendarModo } from './modo-de-trabalho.mjs';
const CODIGO = /\.(?:ts|tsx|js|jsx|mjs|cjs|vue|svelte|php|py|go|rs|rb|java|kt|swift|sql|scss|css)$/i;
export function arquivoDaCadeia(raiz = '') {
    const local = raiz ? join(raiz, '.motor', 'cadeia.json') : '';
    if (local && existsSync(local))
        return local;
    return process.env.MOTOR_CADEIA_FILE || join(RAIZ_MOTOR, 'config', 'cadeia.json');
}
export function lerCadeia(raiz = '') {
    const caminho = arquivoDaCadeia(raiz);
    if (!existsSync(caminho))
        throw new Error(`cadeia.json nao encontrado em ${caminho}`);
    const cru = JSON.parse(readFileSync(caminho, 'utf8'));
    const fases = (cru.fases ?? []).filter(f => f.habilitada !== false);
    if (!fases.length)
        throw new Error('cadeia.json sem fase nenhuma');
    const ids = new Set()
  for (const f of fases) {
    if (typeof f.id !== 'string' || !f.id.trim() || ids.has(f.id)) throw new Error('id de fase inválido ou duplicado')
    ids.add(f.id)
        if (!f.id || !f.rotulo || !f.quando || (!f.especialista && !f.papel))
            throw new Error(`fase incompleta: ${JSON.stringify(f).slice(0, 120)}`);
    }
    return { fases, caminho };
}
const MANIFESTOS = [
    { arquivo: 'package.json', extrair: t => Object.keys({ ...JSON.parse(t).dependencies, ...JSON.parse(t).devDependencies }) },
    { arquivo: 'deno.json', extrair: t => Object.keys(JSON.parse(t).imports ?? {}) },
    { arquivo: 'composer.json', extrair: t => Object.keys({ ...JSON.parse(t).require, ...JSON.parse(t)['require-dev'] }) },
    { arquivo: 'pyproject.toml', extrair: t => {
            const nomes = [];
            for (const bloco of t.matchAll(/^\s*(?:[\w-]*dependencies|requires[\w-]*)\s*=\s*\[([\s\S]*?)\]/gm)) {
                for (const dep of bloco[1].matchAll(/["']\s*([A-Za-z0-9][\w.-]*)/g))
                    nomes.push(dep[1]);
            }
            for (const tabela of t.match(/\[tool\.poetry[\w.]*dependencies\][\s\S]*?(?=\n\[|$)/g) ?? []) {
                for (const dep of tabela.matchAll(/^\s*([A-Za-z0-9][\w.-]*)\s*=/gm))
                    nomes.push(dep[1]);
            }
            return nomes;
        } },
    { arquivo: 'requirements.txt', extrair: t => [...t.matchAll(/^\s*([A-Za-z0-9][\w.-]+)/gm)].map(m => m[1]) },
    { arquivo: 'go.mod', extrair: t => [...t.matchAll(/^\s*([\w.-]+\.[\w.-]+\/[^\s]+)\s+v/gm)].flatMap(m => [m[1], m[1].split('/').pop()]) },
    { arquivo: 'Cargo.toml', extrair: t => [...t.matchAll(/^\s*([A-Za-z0-9][\w-]*)\s*=/gm)].map(m => m[1]) },
    { arquivo: 'Gemfile', extrair: t => [...t.matchAll(/^\s*gem\s+["']([^"']+)["']/gm)].map(m => m[1]) },
    { arquivo: 'pom.xml', extrair: t => [...t.matchAll(/<artifactId>\s*([^<\s]+)\s*<\/artifactId>/g)].map(m => m[1]) },
    { arquivo: 'build.gradle', extrair: t => [...t.matchAll(/["']([\w.-]+):([\w.-]+):/g)].flatMap(m => [m[1], m[2]]) },
    { arquivo: 'build.gradle.kts', extrair: t => [...t.matchAll(/["']([\w.-]+):([\w.-]+):/g)].flatMap(m => [m[1], m[2]]) },
    { arquivo: 'mix.exs', extrair: t => [...t.matchAll(/\{\s*:([a-z_0-9]+)\s*,/g)].map(m => m[1]) },
    { arquivo: 'pubspec.yaml', extrair: t => [...t.matchAll(/^\s{2}([a-z_0-9]+):/gm)].map(m => m[1]) },
    { arquivo: 'Package.swift', extrair: t => [...t.matchAll(/\.package\([^)]*url:\s*["'][^"']*\/([\w.-]+?)(?:\.git)?["']/g)].map(m => m[1]) },
];
const NOMES_DE_MANIFESTO = new Set(MANIFESTOS.map(m => m.arquivo));
function manifestosEm(dir) {
    const achados = MANIFESTOS.filter(m => existsSync(join(dir, m.arquivo)));
    try {
        for (const nome of readdirSync(dir)) {
            if (/\.(?:cs|fs|vb)proj$/i.test(nome)) {
                achados.push({ arquivo: nome, extrair: t => [...t.matchAll(/<PackageReference\s+Include="([^"]+)"/g)].map(m => m[1]) });
            }
        }
    }
    catch { }
    return achados;
}
export function pacoteDoArquivo(raiz, arquivo) {
    const limite = resolve(raiz);
    let dir = dirname(resolve(raiz, arquivo));
    while (dir.startsWith(limite)) {
        if (manifestosEm(dir).length)
            return dir;
        if (dir === limite)
            break;
        dir = dirname(dir);
    }
    return '';
}
export function dependenciasDoProjeto(raiz, arquivos = [], titulo = '') {
    const nomes = new Set();
    const dirs = new Set();
    const ler = dir => {
        for (const manifesto of manifestosEm(dir)) {
            try {
                for (const n of manifesto.extrair(readFileSync(join(dir, manifesto.arquivo), 'utf8')))
                    if (n)
                        nomes.add(n);
            }
            catch { }
        }
    };
    for (const arquivo of arquivos) {
        const dir = pacoteDoArquivo(raiz, arquivo);
        if (dir)
            dirs.add(dir);
    }
    if (!dirs.size && titulo) {
        for (const entrada of readdirSync(raiz, { withFileTypes: true })) {
            if (!entrada.isDirectory() || entrada.name === 'node_modules' || entrada.name.startsWith('.'))
                continue;
            const dir = join(raiz, entrada.name);
            if (!manifestosEm(dir).length)
                continue;
            if (new RegExp(`(?:^|[^a-z0-9])${entrada.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[^a-z0-9]|$)`, 'i').test(titulo))
                dirs.add(dir);
        }
    }
    if (!dirs.size)
        dirs.add(resolve(raiz));
    for (const dir of dirs)
        ler(dir);
    return [...nomes];
}
export async function contextoDaCadeia(raiz, ref, titulo, opcoes = {}) {
    const doPlano = { raiz, textos: [...(opcoes.textos ?? [])], previstos: [...(opcoes.previstos ?? [])] };
    let arvore = '';
    try {
        arvore = (await arvoreDoTrabalho(raiz, opcoes.escopo ?? null)).arvore;
    }
    catch (e) {
        const erro = `nao consegui calcular a arvore do trabalho: ${e instanceof Error ? e.message : String(e)}`;
        return { arquivos: [], linhas: 0, deps: dependenciasDoProjeto(raiz, [], titulo), titulo, semDiff: true, erro, ...doPlano };
    }
    const nomes = await diffContraArvore(raiz, ref, { extra: ['--name-only', '-z', '--no-renames'], arvore, pathspec: ['.'] });
    const numero = await diffContraArvore(raiz, ref, { extra: ['--numstat', '-z', '--no-renames'], arvore, pathspec: ['.'] });
    let arquivos = [], linhas = 0, erro = '';
    if (nomes.err || numero.err) {
        const falha = nomes.err ? nomes : numero;
        erro = `nao consegui ler o diff contra ${ref}: ${(falha.stderr || falha.err.message).trim().split('\n')[0]}`;
    } else if ((nomes.stdout && !nomes.stdout.endsWith('\0')) || (numero.stdout && !numero.stdout.endsWith('\0')) || nomes.stdout.includes('\ufffd')) {
        erro = 'diff truncado ou contém nome de arquivo não decodificável';
    } else {
        arquivos = nomes.stdout ? nomes.stdout.slice(0,-1).split('\0') : [];
        const registros = numero.stdout ? numero.stdout.slice(0,-1).split('\0') : [];
        const nomesDasContagens = [];
        for (const registro of registros) {
            const m = /^(\d+)\t(\d+)\t([\s\S]+)$/.exec(registro);
            if (!m || !Number.isSafeInteger(Number(m[1])) || !Number.isSafeInteger(Number(m[2])) ||
                !Number.isSafeInteger(linhas + Number(m[1]) + Number(m[2]))) { erro = 'contagem do diff ausente, inválida ou fora do limite'; break; }
            linhas += Number(m[1]) + Number(m[2]); nomesDasContagens.push(m[3]);
        }
        if (!erro && (new Set(arquivos).size !== arquivos.length || JSON.stringify([...arquivos].sort()) !== JSON.stringify(nomesDasContagens.sort())))
            erro = 'arquivos e contagens do diff divergem';
    }
    return { arquivos, linhas, deps: dependenciasDoProjeto(raiz, arquivos, titulo), titulo, semDiff: !!erro, ...(erro ? { erro } : {}), ...doPlano };
}
function umaCondicao(c, ctx, elenco) {
    if (c === 'sempre')
        return { vale: true, motivo: 'sempre' };
    if (c === 'houve-escrita' && ctx.arquivos.length)
        return { vale: true, motivo: `${ctx.arquivos.length} arquivo(s) alterado(s)` };
    if (c === 'diff-toca-codigo' && ctx.arquivos.some(a => CODIGO.test(a)))
        return { vale: true, motivo: 'o diff toca codigo' };
    if (c === 'diff-sem-codigo' && !ctx.arquivos.some(a => CODIGO.test(a)))
        return { vale: true, motivo: 'ainda nao ha codigo escrito' };
    if (c === 'sem-diff' && !ctx.arquivos.length)
        return { vale: true, motivo: 'ainda nao ha diff: a fase entra pelo que o plano vai construir' };
    if (c === 'risco') {
        const g = riscoDoTrabalho({ textos: [ctx.titulo], arquivos: ctx.arquivos, raiz: ctx.raiz ?? '' });
        if (g.ativo)
            return { vale: true, motivo: `gatilho de risco (${g.motivos.slice(0, 2).join('; ')}): a tabela de corridas sai do Desenhar` };
    }
    if (c === 'contrato') {
        const g = gatilhoDeContrato({ raiz: ctx.raiz ?? '', textos: [ctx.titulo, ...(ctx.textos ?? [])], previstos: [...(ctx.previstos ?? []), ...ctx.arquivos] });
        if (g.ativo)
            return { vale: true, motivo: `contrato do consumidor (${g.motivos[0]}): o Desenhar le o consumidor e produz a tabela "contratos"` };
    }
    if (c === 'desenho-pago') {
        const r = recomendarModo({ objetivo: ctx.titulo, arquivos: [...(ctx.previstos ?? []), ...ctx.arquivos], raiz: ctx.raiz ?? '' });
        if (r.desenhar !== 'nao')
            return { vale: true, motivo: `modo recomendado ${r.modo} (risco ${r.risco}): Desenhar ${r.desenhar === 'uma' ? 'em uma passada' : 'ate o teto'}` };
        return { vale: false, motivo: '' };
    }
    if (c.startsWith('gatilho:')) {
        const id = c.slice('gatilho:'.length);
        const so = { maxPorFase: 1, perfis: elenco.perfis, especialistas: elenco.especialistas.filter(e => e.id === id) };
        if (!so.especialistas.length)
            return { vale: false, motivo: '' };
        const decidido = decidirEspecs({ ...ctx, papel: undefined, incluirManuais: true }, so);
        if (decidido.length && decidido[0].motivo !== 'nenhum gatilho especifico casou')
            return { vale: true, motivo: `gatilho de ${decidido[0].nome}: ${decidido[0].motivo}` };
    }
    if (c.startsWith('diff-maior-que:')) {
        const n = Number(c.slice('diff-maior-que:'.length));
        if (Number.isFinite(n) && ctx.linhas > n)
            return { vale: true, motivo: `${ctx.linhas} linhas alteradas (> ${n})` };
    }
    return { vale: false, motivo: '' };
}
function validarCondicoesDaCadeia(condicoes, elenco) {
  const simples = new Set(['sempre', 'houve-escrita', 'diff-toca-codigo', 'diff-sem-codigo', 'sem-diff', 'risco', 'contrato', 'desenho-pago'])
  if (!condicoes.length) throw new Error('condição de fase vazia')
  for (const c of condicoes) {
    if (typeof c !== 'string' || !c.trim()) throw new Error('condição de fase inválida')
    for (const parte of c.split('+').map(x => x.trim())) {
      if (simples.has(parte)) continue
      if (parte.startsWith('gatilho:')) {
        const id = parte.slice('gatilho:'.length)
        if (!id || !elenco?.especialistas?.some(e => e.id === id)) throw new Error(`gatilho aponta especialista inexistente: ${id}`)
        continue
      }
      if (parte.startsWith('diff-maior-que:')) {
        const valor = parte.slice('diff-maior-que:'.length)
        if (valor.trim() && Number.isFinite(Number(valor)) && Number(valor) >= 0) continue
      }
      throw new Error(`condição de fase desconhecida ou inválida: ${parte}`)
    }
  }
}
export function avaliarQuando(quando, ctx, elenco) {
    const condicoes = Array.isArray(quando) ? quando : [quando]
  validarCondicoesDaCadeia(condicoes, elenco);
    for (const c of condicoes) {
        const partes = String(c).split('+').map(x => x.trim()).filter(Boolean);
        if (!partes.length)
            continue;
        const avaliadas = [];
        for (const parte of partes) {
            const a = umaCondicao(parte, ctx, elenco);
            avaliadas.push(a);
            if (!a.vale)
                break;
        }
        if (avaliadas.length === partes.length && avaliadas.every(a => a.vale))
            return { vale: true, motivo: avaliadas.map(a => a.motivo).join(' + ') };
    }
    return { vale: false, motivo: '' };
}
export function fasesAplicaveis(ctx, raiz = '') {
    const elenco = lerElenco(raiz);
    const { fases } = lerCadeia(raiz);
    const saida = [];
    for (const fase of fases) {
    if (fase.especialista && !elenco.especialistas.some(e => e.id === fase.especialista)) throw new Error(`fase ${fase.id} aponta especialista inexistente`)
        if (faseDispensada(fase))
            continue;
        const { vale, motivo } = avaliarQuando(fase.quando, ctx, elenco);
        if (!vale)
            continue;
        const especialistas = fase.especialista
            ? decidirEspecs({ ...ctx, incluirManuais: true }, {
                maxPorFase: 1,
                especialistas: elenco.especialistas.filter(e => e.id === fase.especialista),
                perfis: elenco.perfis,
            })
                .map(e => ({ ...e, motivo: motivo }))
            : decidirEspecs({ ...ctx, papel: fase.papel }, elenco);
        if (!especialistas.length)
            throw new Error(`fase ${fase.id} aplicável sem especialista disponível`);
        saida.push({ fase, especialistas, motivo });
    }
    return saida;
}
export function montarPlanoDaCadeia(execucao, aplicaveis, validadores) {
    const obrigatorios = validadores.filter(v => v.obrigatorio).map(v => v.id);
    const sustenta = obrigatorios.length ? obrigatorios : validadores.map(v => v.id);
    const candidatos = [];
    for (const { fase, especialistas } of aplicaveis) {
        for (const e of especialistas) {
            candidatos.push({
                id: `${fase.id}-${e.id}`,
                fase: fase.id,
                arquivos: [...e.arquivos],
                titulo: `${fase.rotulo}: ${e.area}`,
                instrucao: fase.instrucao || e.instrucao || '',
                agente: e.id,
                escopo: e.escopo ?? 'escreve',
                banco: e.banco === true,
            });
        }
    }
    const raiz = execucao.raiz || process.cwd();
    const decisoes = decidirEncadeamento(candidatos, contextoDeIndependencia(raiz, candidatos));
    const porId = new Map(decisoes.map(d => [d.id, d]));
    const microtasks = candidatos.map(c => ({
        id: c.id,
        titulo: c.titulo,
        instrucao: c.instrucao,
        agente: c.agente,
        escopo: c.escopo,
        ...(c.banco ? { banco: true } : {}),
        dependeDe: porId.get(c.id).dependeDe,
        porQue: porQueDoConstruir(c, porId.get(c.id)) || porQueDaPosicao(porId.get(c.id)),
        arquivos: [...c.arquivos],
        criterios: c.escopo === 'read-only' ? [] : sustenta,
    }));
    if (!microtasks.length)
        throw new Error('nenhuma fase se aplica a esta execucao — confira "hii cadeia"');
    return {
        versao: 1,
        origem: 'cadeia',
        id: execucao.id,
        repo: execucao.repo,
        sessaoId: execucao.id,
        objetivo: execucao.objetivo,
        risco: aplicaveis.some(a => a.fase.id === 'blindar') ? 'high' : 'low',
        criterios: [...validadores],
        microtasks,
        rollout: {
            ativacao: 'PR aprovado pelo humano; sem merge automatico',
            sucesso: 'criterios obrigatorios aprovados e zambot liberado',
            interrupcao: 'falha, evidencia inconclusiva ou parada humana',
            reversao: 'reverter a mudanca revisada',
        },
    };
}
function porQueDoConstruir(c, decisao) {
    if (c.fase !== 'construir' || !/^fronteira de fase: construir examina o que provar fez/.test(decisao.motivo))
        return '';
    return `o Provar vem antes (${decisao.dependeDe.join(', ')}): os testes dele ja existem e o motor provou que falham; construir e o que os faz passar`;
}
export function porQueDaPosicao(decisao) {
    if (decisao.motivo)
        return decisao.motivo;
    if (decisao.paralelosA.length)
        return decisao.paralelosA.map(p => `independente de ${p.id}: ${p.motivo}`).join(' | ');
    return 'primeira microtask do plano: nao ha o que anteceder';
}

// Correspondência da origem (E-011/E-185): candidato não é prova de fase.
export function candidatasDaFase(aplicavel, microtasks, elenco) {
    const fase = aplicavel?.fase, especialistas = aplicavel?.especialistas;
    if (!fase?.id || !Array.isArray(especialistas) || !Array.isArray(microtasks) || !Array.isArray(elenco?.especialistas))
        throw new Error('dados das candidatas de fase inválidos');
    const escreve = m => {
        const e = elenco.especialistas.find(x => String(x.id).toLowerCase() === String(m.agente ?? '').toLowerCase());
        return !!e && e.escopo === 'escreve' && m.escopo !== 'read-only';
    };
    if (fase.id === 'construir') return microtasks.filter(escreve);
    if (!fase.especialista) {
        const daFase = microtasks.filter(m => m.fase === fase.id && escreve(m));
        if (daFase.length) return daFase;
    }
    const ids = new Set(especialistas.map(e => String(e.id ?? '').toLowerCase()).filter(Boolean));
    return microtasks.filter(m => ids.has(String(m.agente ?? '').toLowerCase()));
}
