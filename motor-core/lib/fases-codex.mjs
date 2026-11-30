// Diagnóstico de fases; candidatos não comprovam execução da fase.
import { lerExecucao, lerPlano } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { contextoDaCadeia, fasesAplicaveis } from './cadeia.mjs';
import { dispensasDoPlano } from './dispensa-de-fase.mjs';
import { fingerprintDoTrabalho } from './evidencias.mjs';
import { lerElenco } from './despacho.mjs';
import { runGit } from './git.mjs';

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

// Apenas indica a vigência do registro de microtask; não certifica a fase.
export function vigenciaDasCandidatas(aplicavel, candidatas, checkpoint, fingerprint) {
    if (aplicavel.fase.revalidarSe !== 'fingerprint-mudou') return null;
    const feitas = new Set(checkpoint?.feitas ?? []);
    const concluidas = candidatas.filter(m => feitas.has(m.id));
    if (!concluidas.length) return { estado: 'sem-candidata-concluida' };
    const tentativas = checkpoint?.tentativas ?? [];
    const registros = concluidas.map(m => [...tentativas].reverse().find(t => t.microtask === m.id && t.estado === 'concluida'));
    const fingerprints = registros.map(t => t?.tipo === 'leitura' ? t.fingerprint : t?.fingerprintDoFecho);
    if (fingerprints.some(f => typeof f === 'string' && f === fingerprint)) return { estado: 'registro-na-arvore-atual' };
    if (fingerprints.some(f => typeof f !== 'string' || !f)) return { estado: 'indeterminada' };
    return { estado: 'reauditoria-necessaria' };
}

export async function diagnosticarFasesCodex({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!['PLAN_APPROVED', 'EXECUTING'].includes(estado.status) || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('diagnóstico exige plano assinado vigente');
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(estado.baseRef ?? ''))) throw new Error('base imutável ausente');
    const plano = lerPlano(dir, estado.planoRevisao).plano, fingerprint = await fingerprintDoTrabalho(raiz);
    const esperado = estado.checkpoint?.feitas?.length ? estado.checkpoint.fingerprint : estado.aprovacaoDoPlano?.fingerprint;
    if (fingerprint !== esperado) throw new Error('árvore difere do último checkpoint');
    const ramo = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    if (ramo.err || ramo.stdout.trim() !== estado.ramo) throw new Error('ramo mudou desde a abertura');
    if (estado.baseOrigem === 'indice') {
        const head = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
        if (head.err || head.stdout.trim() !== estado.headNaAbertura) throw new Error('HEAD mudou desde a abertura sobre o índice');
    }
    const previstos = [...new Set(plano.microtasks.flatMap(m => m.arquivos))];
    const textos = plano.microtasks.flatMap(m => [m.titulo, m.instrucao]);
    const ctx = await contextoDaCadeia(raiz, estado.baseRef, plano.objetivo, { previstos, textos });
    if (ctx.erro) throw new Error(`não foi possível determinar fases: ${ctx.erro}`);
    const elenco = lerElenco(raiz), dispensas = dispensasDoPlano(plano);
    const fases = fasesAplicaveis(ctx, raiz).map(aplicavel => {
        const { fase, motivo } = aplicavel;
        const dispensa = dispensas.find(d => d.fase === fase.id) ?? null;
        const selecionadas = candidatasDaFase(aplicavel, plano.microtasks, elenco);
        const candidatas = selecionadas.map(m => ({ id: m.id, agente: m.agente, concluida: estado.checkpoint?.feitas?.includes(m.id) === true }));
        const vigencia = vigenciaDasCandidatas(aplicavel, selecionadas, estado.checkpoint, fingerprint);
        return { id: fase.id, rotulo: fase.rotulo, motivo, dispensa, candidatas, vigencia, conclusaoDaFaseVerificada: false };
    });
    const snapshot = await fingerprintDoTrabalho(raiz);
    const ramoDepois = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const headDepois = estado.baseOrigem === 'indice' ? await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']) : null;
    if (headDepois && (headDepois.err || headDepois.stdout.trim() !== estado.headNaAbertura)) throw new Error('HEAD mudou durante diagnóstico');
    if (snapshot !== fingerprint || ramoDepois.err || ramoDepois.stdout.trim() !== estado.ramo || JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado, árvore, ramo ou plano mudou durante diagnóstico');
    return { id, fingerprint, fases, dispensas, modoSomenteExecucao: process.env.MOTOR_SO_EXECUCAO === '1',
        aviso: 'Candidatas são correspondências por papel ou especialista; não comprovam conclusão das fases nem autorizam certificação.' };
}
