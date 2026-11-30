import { existsSync } from 'node:fs';
import { problemaDasTabelas } from './risco.mjs';
import { recusaDosRequisitos } from './requisitos.mjs';
import { problemaDasDecisoesDoDono } from './decisoes-do-dono.mjs';
import { problemaDaDispensaDeFase } from './dispensa-de-fase.mjs';
export class ErroDeContrato extends Error {
    constructor(codigo, campo, mensagem) {
        super(`${campo}: ${mensagem}`);
        this.codigo = codigo;
        this.campo = campo;
        this.name = 'ErroDeContrato';
    }
}
function exigir(condicao, campo, mensagem) {
    if (!condicao)
        throw new ErroDeContrato('invalido', campo, mensagem);
}
export function idValido(id) {
    return typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(id);
}
function texto(valor) {
    return typeof valor === 'string' && valor.trim().length > 0;
}
function lista(valor) {
    return Array.isArray(valor) && valor.every(texto) && new Set(valor).size === valor.length;
}
function relativo(caminho) {
    return typeof caminho === 'string' && !/^(?:[\\/]|[a-z]:)/i.test(caminho) && !caminho.includes('\0') && !caminho.split(/[\\/]/).includes('..');
}
export function contarLinhas(documento) {
    return documento.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length;
}
export function ondasEstritas(microtasks) {
    const ids = new Set(microtasks.map(m => m.id));
    exigir(ids.size === microtasks.length, 'microtasks', 'IDs duplicados');
    for (const m of microtasks) {
        exigir(lista(m.dependeDe), `microtasks.${m.id}.dependeDe`, 'lista invalida ou duplicada');
        for (const dep of m.dependeDe)
            exigir(ids.has(dep), `microtasks.${m.id}.dependeDe`, `referencia ausente: ${dep}`);
    }
    const feitas = new Set();
    const ondas = [];
    while (feitas.size < ids.size) {
        const pendentes = microtasks.filter(m => !feitas.has(m.id));
        const prontas = pendentes.filter(m => m.dependeDe.every(d => feitas.has(d)));
        exigir(prontas.length > 0, 'microtasks.dependeDe', `ciclo: ${pendentes.map(m => m.id).join(', ')}`);
        ondas.push(prontas);
        for (const m of prontas)
            feitas.add(m.id);
    }
    return ondas;
}
const CAMINHO_FORA = /(?:^|[\s`'"(])((?:~|\.\.)?\/[\w.@~-]+(?:\/[\w.@-]+)+)/g;
const ROTA_HTTP = /^\/(?:api|v\d+|graphql|rest|rpc|webhooks?|hooks|health|healthz|heartbeat|auth|oauth2?|admin)(?:\/|$)/i;
const RAIZ_DO_DISCO = /^\/(?:tmp|home|Users|root|etc|var|usr|opt|mnt|srv|private|proc|dev|run|media|workspace|workspaces)(?:\/|$)/;
export function absolutoDeArquivo(c) {
    if (existsSync(c))
        return true;
    if (ROTA_HTTP.test(c))
        return false;
    return RAIZ_DO_DISCO.test(c) || /\.[A-Za-z0-9]{1,8}$/.test(c.split('/').pop() ?? '');
}
export function caminhosForaDoWorktree(plano) {
    const declarados = new Set((Array.isArray(plano?.contratos) ? plano.contratos : []).flatMap(c => c?.arquivos ?? []));
    const linhas = [];
    for (const m of plano?.microtasks ?? []) {
        const achados = [...String(m?.instrucao ?? '').matchAll(CAMINHO_FORA)].map(x => x[1])
            .filter(c => (c.startsWith('~/') || c.startsWith('../') || (c.startsWith('/') && absolutoDeArquivo(c))) && !declarados.has(c));
        if (achados.length)
            linhas.push(`${m.id}: ${[...new Set(achados)].join(', ')}`);
    }
    return linhas;
}
export function validarPlano(plano) {
    exigir(!!plano && typeof plano === 'object' && !Array.isArray(plano), 'plano', 'objeto obrigatorio');
    if (plano.versao !== 1)
        throw new ErroDeContrato('versao-incompativel', 'versao', 'suportada: 1');
    exigir(idValido(plano.id), 'id', 'ID invalido');
    exigir(idValido(plano.sessaoId), 'sessaoId', 'ID invalido');
    exigir(texto(plano.repo) && /^[^\s/]+\/[^\s/]+(?:\/[^\s/]+)?$/.test(plano.repo), 'repo', 'use owner/repo');
    exigir(texto(plano.objetivo), 'objetivo', 'obrigatorio');
    exigir(plano.risco === 'low' || plano.risco === 'high', 'risco', 'use low ou high');
    if (plano.entrega !== undefined)
        exigir(lista(plano.entrega) && plano.entrega.length > 0 && plano.entrega.every(relativo), 'entrega', 'lista de caminhos relativos dentro do worktree, sem duplicacao');
    exigir(Array.isArray(plano.criterios) && plano.criterios.length > 0, 'criterios', 'ao menos um criterio');
    const criterios = new Set();
    for (const c of plano.criterios) {
        exigir(!!c && idValido(c.id) && !criterios.has(c.id), 'criterios.id', 'ID invalido ou duplicado');
        criterios.add(c.id);
        exigir(texto(c.descricao) && typeof c.obrigatorio === 'boolean', `criterios.${c.id}`, 'descricao e obrigatoriedade necessarias');
        if (c.naoAplicavel !== undefined)
            exigir(texto(c.naoAplicavel), `criterios.${c.id}.naoAplicavel`, 'justifique');
        if (c.paralelo !== undefined)
            exigir(typeof c.paralelo === 'boolean', `criterios.${c.id}.paralelo`, 'use true ou false');
        if (c.comando) {
            const cmd = c.comando;
            exigir(texto(cmd.binario) && Array.isArray(cmd.argumentos) && cmd.argumentos.every(a => typeof a === 'string'), `criterios.${c.id}.comando`, 'binario e argumentos invalidos');
            exigir(relativo(cmd.diretorio), `criterios.${c.id}.diretorio`, 'use caminho relativo dentro do worktree');
            exigir(Number.isInteger(cmd.timeoutMs) && cmd.timeoutMs > 0 && cmd.timeoutMs <= 900000, `criterios.${c.id}.timeoutMs`, 'intervalo permitido: 1-900000');
        }
    }
    exigir(Array.isArray(plano.microtasks) && plano.microtasks.length > 0, 'microtasks', 'ao menos uma microtask');
    for (const m of plano.microtasks) {
        exigir(!!m && idValido(m.id) && texto(m.titulo) && texto(m.instrucao) && texto(m.agente), 'microtasks', 'ID, titulo, instrucao e agente obrigatorios');
        exigir(lista(m.arquivos) && m.arquivos.every(relativo), `microtasks.${m.id}.arquivos`, 'caminhos relativos sem duplicacao');
        if (m.escopo !== undefined)
            exigir(m.escopo === 'escreve' || m.escopo === 'read-only', `microtasks.${m.id}.escopo`, 'use "escreve" ou "read-only"');
        if (m.banco !== undefined)
            exigir(typeof m.banco === 'boolean', `microtasks.${m.id}.banco`, 'use true (a microtask precisa do banco) ou false');
        const podeSemCriterio = m.escopo === 'read-only';
        exigir(lista(m.criterios) && (m.criterios.length > 0 || podeSemCriterio) && m.criterios.every(c => criterios.has(c)), `microtasks.${m.id}.criterios`, podeSemCriterio ? 'referencia a criterio ausente' : 'referencia a criterio ausente ou lista vazia');
    }
    if (plano.alteracoesConfiguracao !== undefined) {
        exigir(Array.isArray(plano.alteracoesConfiguracao), 'alteracoesConfiguracao', 'use lista de arquivos e justificativas');
        const arquivos = new Set();
        for (const item of plano.alteracoesConfiguracao) {
            exigir(!!item && relativo(item.arquivo) && !arquivos.has(item.arquivo) && texto(item.motivo) && item.motivo.trim().length >= 12, 'alteracoesConfiguracao', 'arquivo relativo único e motivo com ao menos 12 caracteres');
            exigir(plano.microtasks.some(m => m.escopo !== 'read-only' && m.arquivos.includes(item.arquivo)), 'alteracoesConfiguracao', 'arquivo deve constar em microtask escritora');
            arquivos.add(item.arquivo);
        }
    }
    if (plano.aceitesDeRegua !== undefined) {
        exigir(Array.isArray(plano.aceitesDeRegua), 'aceitesDeRegua', 'use lista de arquivos e motivos');
        const vistos = new Set();
        for (const item of plano.aceitesDeRegua) {
            exigir(!!item && relativo(item.arquivo) && !vistos.has(item.arquivo) && texto(item.motivo) && item.motivo.trim().length >= 20 && item.motivo.length <= 500,
                'aceitesDeRegua', 'arquivo relativo único e motivo com 20 a 500 caracteres');
            exigir(plano.alteracoesConfiguracao?.some(c => c.arquivo === item.arquivo), 'aceitesDeRegua', 'cada arquivo precisa estar declarado em alteracoesConfiguracao');
            vistos.add(item.arquivo);
        }
    }
    ondasEstritas(plano.microtasks);
    const tabela = problemaDasTabelas(plano);
    exigir(!tabela, tabela?.campo ?? 'corridas', tabela?.mensagem ?? '');
    const requisitos = recusaDosRequisitos(plano);
    exigir(!requisitos, requisitos?.campo ?? 'requisitos', requisitos?.mensagem ?? '');
    const decisoes = problemaDasDecisoesDoDono(plano);
    exigir(!decisoes, decisoes?.campo ?? 'decisoesDoDono', decisoes?.mensagem ?? '');
    const dispensa = problemaDaDispensaDeFase(plano);
    exigir(!dispensa, dispensa?.campo ?? 'dispensaDeFase', dispensa?.mensagem ?? '');
    exigir(!!plano.rollout && ['ativacao', 'sucesso', 'interrupcao', 'reversao'].every(k => texto(plano.rollout[k])), 'rollout', 'ativacao, sucesso, interrupcao e reversao obrigatorios');
    exigir(linhasDoPlano(plano) <= LIMITE_DE_LINHAS, 'plano', `limite de ${LIMITE_DE_LINHAS} linhas (as tabelas corridas, garantias e contratos contam uma linha por linha); divida o planejamento`);
    return plano;
}
const LIMITE_DE_LINHAS = 500;
const TABELAS_DO_MOTOR = ['corridas', 'garantias', 'contratos', 'requisitos'];
export function linhasDoPlano(plano) {
    const resto = { ...plano };
    let linhasDasTabelas = 0;
    for (const k of TABELAS_DO_MOTOR) {
        if (!Array.isArray(plano?.[k]))
            continue;
        delete resto[k];
        linhasDasTabelas += plano[k].reduce((n, item) => n + 1 + (k === 'contratos' && Array.isArray(item?.campos) ? item.campos.length : 0), 0);
    }
    return contarLinhas(JSON.stringify(resto, null, 2)) + linhasDasTabelas;
}
export function lerDocumentoDePlano(documento) {
    return validarPlano(JSON.parse(documento));
}
