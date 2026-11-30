import { randomUUID } from 'node:crypto';
import { existsSync, linkSync, lstatSync, mkdirSync, realpathSync, unlinkSync } from 'node:fs';
import { dirname, join, posix, sep } from 'node:path';
export const MARCA_DAS_OPERACOES = 'OPERACOES_DE_ARQUIVO';
export const MAX_OPERACOES = 50;
const MARCA_EM_LINHA_PROPRIA = new RegExp(`^[ \\t*_\`#-]*${MARCA_DAS_OPERACOES}[ \\t*_\`:]*$`, 'gm');
export const INSTRUCAO_DAS_OPERACOES = `Para solicitar ao motor que MOVA ou APAGUE arquivo, peca no FIM do seu resumo, com a linha ${MARCA_DAS_OPERACOES} e o JSON na linha seguinte: {"operacoes":[{"tipo":"mover","de":"<caminho>","para":"<caminho>"},{"tipo":"apagar","caminho":"<caminho>"}]}. O motor so executa caminho dos ARQUIVOS PREVISTOS (no mover, origem e destino), so arquivo (nunca pasta, symlink, .git, .env* nem node_modules), e recusa tudo se uma operacao for recusada. Edicao de conteudo continua sendo sua, com Edit/Write.`;
function foraDeBlocoDeCodigo(texto, indice) {
    let cerca = null;
    for (const linha of texto.slice(0, indice).split(/\r?\n/)) {
        const m = linha.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
        if (!m) continue;
        if (!cerca) cerca = m[1];
        else if (m[1][0] === cerca[0] && m[1].length >= cerca.length && !m[2].trim()) cerca = null;
    }
    return !cerca;
}
export function lerPedidoDeOperacoes(texto) {
    const t = String(texto ?? '');
    const linhas = [...t.matchAll(MARCA_EM_LINHA_PROPRIA)].filter(m => !/^(?: {4}|\t)/.test(m[0]) && foraDeBlocoDeCodigo(t, m.index));
    if (!linhas.length)
        return { pedido: false, operacoes: [], erro: '' };
    const ultima = linhas[linhas.length - 1];
    const resto = t.slice(ultima.index + ultima[0].length);
    const cabecalho = resto.match(/^\s*(?:```(?:json)?[ \t]*\r?\n[ \t]*)?\{/i);
    const inicio = cabecalho ? cabecalho[0].lastIndexOf('{') : -1;
    if (inicio < 0)
        return { pedido: true, operacoes: [], erro: `a marca ${MARCA_DAS_OPERACOES} veio sem o JSON {"operacoes":[...]}` };
    let fundo = 0;
    let emTexto = false;
    let escapado = false;
    let fim = -1;
    for (let k = inicio; k < resto.length; k++) {
        const c = resto[k];
        if (emTexto) {
            if (escapado)
                escapado = false;
            else if (c === '\\')
                escapado = true;
            else if (c === '"')
                emTexto = false;
            continue;
        }
        if (c === '"')
            emTexto = true;
        else if (c === '{')
            fundo++;
        else if (c === '}' && --fundo === 0) {
            fim = k;
            break;
        }
    }
    if (fim < 0)
        return { pedido: true, operacoes: [], erro: 'o JSON do pedido de operacoes de arquivo nao fecha' };
    if (!/^\s*(?:```)?\s*$/.test(resto.slice(fim + 1)))
        return { pedido: true, operacoes: [], erro: 'o pedido de operacoes precisa terminar no JSON' };
    let cru;
    try {
        cru = JSON.parse(resto.slice(inicio, fim + 1));
    }
    catch (e) {
        return { pedido: true, operacoes: [], erro: `o JSON do pedido de operacoes de arquivo nao e valido (${e instanceof Error ? e.message : String(e)})` };
    }
    if (!Array.isArray(cru?.operacoes))
        return { pedido: true, operacoes: [], erro: 'o pedido de operacoes de arquivo precisa de "operacoes": [...]' };
    return { pedido: true, operacoes: cru.operacoes, erro: '' };
}
export function normalizarCaminho(bruto) {
    if (typeof bruto !== 'string' || !bruto.trim())
        return { motivo: 'caminho vazio' };
    if (bruto.includes('\0'))
        return { motivo: 'caminho com byte nulo' };
    const c = bruto.trim().replace(/\\/g, '/');
    if (c.startsWith('/') || /^[a-z]:/i.test(c) || c.startsWith('~'))
        return { motivo: `caminho absoluto ou do home (${bruto}): so relativo a raiz do repositorio` };
    const n = posix.normalize(c).replace(/^(?:\.\/)+/, '').replace(/\/+$/, '');
    if (!n || n === '.')
        return { motivo: 'a raiz do repositorio nao se move nem se apaga' };
    if (n === '..' || n.startsWith('../') || c.split('/').includes('..'))
        return { motivo: `caminho que sai da arvore (${bruto})` };
    const partes = n.split('/');
    if (partes.includes('.git'))
        return { motivo: `${bruto}: .git nao se toca` };
    if (partes.includes('node_modules'))
        return { motivo: `${bruto}: node_modules nao se toca` };
    if (partes.some(p => /^\.env(?:\..*)?$/i.test(p)))
        return { motivo: `${bruto}: arquivo .env* nao se toca` };
    return { caminho: n };
}
export function dentroDoWriteSet(c, previstos) {
    return previstos.some(p => c === p || c.startsWith(p.endsWith('/') ? p : `${p}/`));
}
function symlinkNoCaminho(raiz, caminho) {
    let acumulado = raiz;
    for (const parte of caminho.split('/')) {
        acumulado = join(acumulado, parte);
        let st;
        try {
            st = lstatSync(acumulado);
        }
        catch {
            return '';
        }
        if (st.isSymbolicLink())
            return acumulado.slice(raiz.length + 1) || parte;
    }
    return '';
}
export function conferirOperacoes(raiz, writeSet, operacoes) {
    const recusas = [];
    const plano = [];
    const previstos = writeSet.map(a => String(a).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')).filter(Boolean);
    if (!previstos.length)
        return { plano, recusas: ['a microtask nao declara arquivos previstos: sem write set, o motor nao move nem apaga nada'] };
    if (!operacoes.length)
        return { plano, recusas: ['o pedido nao traz operacao nenhuma'] };
    if (operacoes.length > MAX_OPERACOES)
        return { plano, recusas: [`${operacoes.length} operacoes: o teto por pedido e ${MAX_OPERACOES}`] };
    let raizReal;
    try {
        raizReal = realpathSync(raiz);
    }
    catch {
        return { plano, recusas: ['nao consegui resolver a raiz do repositorio'] };
    }
    const origens = new Set();
    const destinos = new Set();
    for (const [i, op] of operacoes.entries()) {
        const nome = `operacao ${i + 1}`;
        const tipo = op?.tipo;
        if (tipo !== 'mover' && tipo !== 'apagar') {
            recusas.push(`${nome}: tipo "${String(tipo)}" nao existe (use "mover" ou "apagar")`);
            continue;
        }
        const quais = tipo === 'mover' ? [['de', op.de], ['para', op.para]] : [['caminho', op.caminho]];
        const norm = quais.map(([campo, v]) => ({ campo, ...normalizarCaminho(v) }));
        const ruim = norm.find(n => n.motivo);
        if (ruim) {
            recusas.push(`${nome}: ${ruim.campo}: ${ruim.motivo}`);
            continue;
        }
        const fora = norm.find(n => !dentroDoWriteSet(n.caminho, previstos));
        if (fora) {
            recusas.push(`${nome}: ${fora.campo} "${fora.caminho}" esta fora dos arquivos previstos da microtask (${previstos.join(', ')})`);
            continue;
        }
        const origem = norm[0].caminho;
        const sym = symlinkNoCaminho(raizReal, origem);
        if (sym) {
            recusas.push(`${nome}: "${origem}" passa por symlink (${sym}) — o motor nao segue symlink`);
            continue;
        }
        let st;
        try {
            st = lstatSync(join(raizReal, origem));
        }
        catch {
            recusas.push(`${nome}: "${origem}" nao existe`);
            continue;
        }
        if (!st.isFile()) {
            recusas.push(`${nome}: "${origem}" nao e arquivo (pasta nao se move nem se apaga)`);
            continue;
        }
        if (origens.has(origem)) {
            recusas.push(`${nome}: "${origem}" ja entra noutra operacao deste pedido`);
            continue;
        }
        origens.add(origem);
        if (tipo === 'apagar') {
            plano.push({ tipo, caminho: origem });
            continue;
        }
        const destino = norm[1].caminho;
        if (destino === origem) {
            recusas.push(`${nome}: origem e destino sao o mesmo arquivo`);
            continue;
        }
        const symDestino = symlinkNoCaminho(raizReal, destino);
        if (symDestino) {
            recusas.push(`${nome}: o destino "${destino}" passa por symlink (${symDestino})`);
            continue;
        }
        if (existsSync(join(raizReal, destino)) || destinos.has(destino)) {
            recusas.push(`${nome}: o destino "${destino}" ja existe — o motor nao sobrescreve`);
            continue;
        }
        let ancestral = dirname(join(raizReal, destino));
        while (!existsSync(ancestral) && ancestral !== dirname(ancestral))
            ancestral = dirname(ancestral);
        let real;
        try {
            real = realpathSync(ancestral);
        }
        catch {
            recusas.push(`${nome}: nao resolvi a pasta do destino "${destino}"`);
            continue;
        }
        if (real !== raizReal && !real.startsWith(raizReal + sep)) {
            recusas.push(`${nome}: o destino "${destino}" cai fora da arvore`);
            continue;
        }
        destinos.add(destino);
        plano.push({ tipo, de: origem, para: destino });
    }
    return { plano, recusas };
}
export function moverSemSobrescrever(origem, destino) {
    linkSync(origem, destino);
    try {
        unlinkSync(origem);
    } catch (e) {
        try {
            const a = lstatSync(origem), b = lstatSync(destino);
            if (a.dev === b.dev && a.ino === b.ino) unlinkSync(destino);
        } catch { /* preservar evidência se a limpeza não for segura */ }
        throw e;
    }
}
function existeEntrada(caminho) {
    try { lstatSync(caminho); return true; } catch (e) { if (e?.code === 'ENOENT') return false; throw e; }
}
export function aplicarOperacoes(raiz, writeSet, operacoes) {
    const { plano, recusas } = conferirOperacoes(raiz, writeSet, operacoes);
    if (recusas.length)
        return { aplicadas: [], recusas };
    const raizReal = realpathSync(raiz);
    const feitas = [];
    const removidas = [];
    try {
        for (const op of plano) {
            if (op.tipo === 'apagar') {
                const origem = join(raizReal, op.caminho);
                const reserva = join(dirname(origem), `.hii-removido-${randomUUID()}`);
                moverSemSobrescrever(origem, reserva);
                removidas.push({ origem, reserva });
            } else {
                mkdirSync(dirname(join(raizReal, op.para)), { recursive: true });
                moverSemSobrescrever(join(raizReal, op.de), join(raizReal, op.para));
            }
            feitas.push(op);
        }
    } catch (e) {
        const falhas = [];
        for (const op of [...feitas].reverse()) {
            try {
                if (op.tipo === 'apagar') {
                    const entrada = removidas.find(r => r.origem === join(raizReal, op.caminho));
                    if (existeEntrada(entrada.origem)) throw new Error('origem reapareceu');
                    moverSemSobrescrever(entrada.reserva, entrada.origem);
                } else {
                    const origem = join(raizReal, op.de);
                    if (existeEntrada(origem)) throw new Error('origem reapareceu');
                    moverSemSobrescrever(join(raizReal, op.para), origem);
                }
            } catch (erro) { falhas.push(`${descreverOperacao(op)}: ${erro instanceof Error ? erro.message : String(erro)}`); }
        }
        return { aplicadas: falhas.length ? feitas : [], recusas: [`falhou no meio (${e instanceof Error ? e.message : String(e)}); ${falhas.length ? `reversao incompleta: ${falhas.join('; ')}` : 'operacoes anteriores revertidas'}`] };
    }
    const falhasLimpeza = [];
    for (const r of removidas) {
        try { unlinkSync(r.reserva); } catch (e) { falhasLimpeza.push(`${r.reserva}: ${e instanceof Error ? e.message : String(e)}`); }
    }
    return { aplicadas: feitas, recusas: falhasLimpeza.length ? [`nao foi possivel remover reserva: ${falhasLimpeza.join('; ')}`] : [] };
}
export const descreverOperacao = op => (op.tipo === 'mover' ? `mover ${op.de} -> ${op.para}` : `apagar ${op.caminho}`);
