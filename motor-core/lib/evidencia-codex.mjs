// Coleta isolada de critérios: não encerra fases nem certifica a execução.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { arquivoDeEvidencias, coletarEvidencias, fingerprintDoTrabalho, relatorioConsistente } from './evidencias.mjs';
import { ancorarOnda, abrirIsolamento, limparIsolamento } from './isolamento.mjs';
import { runGit } from './git.mjs';

async function contexto(raiz, id) {
    const { dir, estado } = lerExecucao(raiz, id);
    if (estado.status !== 'EXECUTING' || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('evidência exige plano assinado e execução em andamento');
    const { plano, hash } = lerPlano(dir, estado.planoRevisao);
    if (hash !== estado.planoHash) throw new Error('plano alterado');
    const feitas = estado.checkpoint?.feitas, tentativas = estado.checkpoint?.tentativas;
    if (!Array.isArray(feitas) || !Array.isArray(tentativas) || new Set(feitas).size !== feitas.length ||
        feitas.length !== plano.microtasks.length || plano.microtasks.some(m => !feitas.includes(m.id) || m.dependeDe.some(d => !feitas.includes(d))) ||
        tentativas.some(t => ['executando', 'proposta', 'integrando', 'aplicada'].includes(t?.estado))) throw new Error('microtasks pendentes ou checkpoint inválido');
    const ramo = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    if (ramo.err || ramo.stdout.trim() !== estado.ramo) throw new Error('ramo mudou desde a abertura');
    if (estado.baseOrigem === 'indice') {
        const head = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
        if (head.err || head.stdout.trim() !== estado.headNaAbertura) throw new Error('HEAD mudou desde a abertura sobre o índice');
    }
    const fingerprint = await fingerprintDoTrabalho(raiz);
    if (fingerprint !== estado.checkpoint.fingerprint) throw new Error('árvore mudou desde o checkpoint');
    return { dir, estado, plano, fingerprint };
}

export async function coletarEvidenciaCodex({ raiz, id }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'evidencias');
    let isolamento;
    try {
        const ctx = await contexto(raiz, id), antes = JSON.stringify(ctx.estado);
        const ancora = await ancorarOnda(raiz);
        const arvore = await runGit(raiz, ['rev-parse', '--verify', `${ancora}^{tree}`]);
        if (arvore.err || createHash('sha256').update(arvore.stdout.trim()).digest('hex') !== ctx.fingerprint) throw new Error('árvore mudou antes do isolamento');
        isolamento = await abrirIsolamento(raiz, id, ['evidencias'], ancora);
        const posto = isolamento.postos[0].dir;
        if (await fingerprintDoTrabalho(posto) !== ctx.fingerprint) throw new Error('worktree de evidência difere do checkpoint');
        const pasta = join(dir, 'evidencias-codex');
        const relatorio = await coletarEvidencias(ctx.plano, ctx.estado.planoRevisao, posto, pasta);
        const depois = await contexto(raiz, id);
        if (JSON.stringify(depois.estado) !== antes || depois.fingerprint !== ctx.fingerprint || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado, árvore ou plano mudou durante evidências');
        if (relatorio.fingerprint !== ctx.fingerprint || !relatorioConsistente(relatorio, { plano: ctx.plano, revisao: ctx.estado.planoRevisao })) throw new Error('relatório de evidências inconsistente');
        const arquivo = arquivoDeEvidencias(pasta, id, ctx.estado.planoRevisao);
        const registro = { versao: 1, instante: relatorio.instante, planoHash: ctx.estado.planoHash, planoRevisao: ctx.estado.planoRevisao,
            fingerprint: ctx.fingerprint, arquivo, hash: createHash('sha256').update(readFileSync(arquivo)).digest('hex'), aprovado: relatorio.aprovado };
        ctx.estado.evidenciasCodex = registro; salvarExecucao(dir, ctx.estado);
        if (JSON.stringify(lerExecucao(raiz, id).estado.evidenciasCodex) !== JSON.stringify(registro)) throw new Error('evidência não foi persistida');
        return { ...registro, evidencias: relatorio.evidencias, requisitosVerificados: false, certificada: false };
    } finally {
        try { if (isolamento) await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
        finally { soltarTravaDoLaco(dir); }
    }
}

export async function evidenciaCodexVigente({ raiz, id }) {
    try {
        const ctx = await contexto(raiz, id), r = ctx.estado.evidenciasCodex;
        const arquivo = arquivoDeEvidencias(join(ctx.dir, 'evidencias-codex'), id, ctx.estado.planoRevisao);
        if (!r || r.versao !== 1 || r.aprovado !== true || r.arquivo !== arquivo || r.planoHash !== ctx.estado.planoHash ||
            r.planoRevisao !== ctx.estado.planoRevisao || r.fingerprint !== ctx.fingerprint) return false;
        const documento = readFileSync(arquivo);
        if (createHash('sha256').update(documento).digest('hex') !== r.hash) return false;
        const relatorio = JSON.parse(documento);
        if (relatorio.aprovado !== true || relatorio.fingerprint !== ctx.fingerprint || !relatorioConsistente(relatorio, { plano: ctx.plano, revisao: ctx.estado.planoRevisao })) return false;
        const depois = await contexto(raiz, id);
        return JSON.stringify(depois.estado) === JSON.stringify(ctx.estado) && depois.fingerprint === ctx.fingerprint && assinaturaDoPlanoVigente({ raiz, id });
    } catch { return false; }
}
