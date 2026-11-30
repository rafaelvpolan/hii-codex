// Preparação verificável: ainda não executa nem altera o checkout.
import { lstatSync } from 'node:fs';
import { join } from 'node:path';
import { normalizarCaminho } from './operacoes-de-arquivo.mjs';
import { lerExecucao, lerPlano } from './estado.mjs';
import { assinaturaDoPlanoVigente, avaliarRascunho } from './plano-codex.mjs';
import { lerElenco, perfilDePapel } from './despacho.mjs';
import { contratoParaOsArquivos } from './contrato-do-repo.mjs';
import { baseParaOPayload } from './base.mjs';
import { blocoDasTabelas } from './risco.mjs';
import { promptDoEspecialista } from './harness.mjs';
import { fingerprintDoTrabalho } from './evidencias.mjs';
import { runGit } from './git.mjs';

export async function prepararProximaMicrotask({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!['PLAN_APPROVED', 'EXECUTING'].includes(estado.status) || !assinaturaDoPlanoVigente({ raiz, id }))
        throw new Error('plano assinado ausente ou inválido');
    const plano = lerPlano(dir, estado.planoRevisao).plano;
    const avaliacao = await avaliarRascunho(estado, plano, raiz);
    if (avaliacao.pendencias.length) throw new Error(`plano tem pendências: ${avaliacao.pendencias.join('; ')}`);
    const feitas = estado.checkpoint?.feitas, tentativas = estado.checkpoint?.tentativas;
    if (!Array.isArray(feitas) || !Array.isArray(tentativas) || new Set(feitas).size !== feitas.length ||
        feitas.some(f => !plano.microtasks.some(m => m.id === f))) throw new Error('checkpoint inválido');
    if (tentativas.some(t => t?.estado === 'executando')) throw new Error('já há microtask em execução');
    for (const m of plano.microtasks.filter(m => feitas.includes(m.id)))
        if (m.dependeDe.some(d => !feitas.includes(d))) throw new Error('checkpoint viola dependências');
    const m = plano.microtasks.find(m => !feitas.includes(m.id) && m.dependeDe.every(d => feitas.includes(d)));
    if (!m) {
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado ou plano mudou durante preparação');
        return { concluido: true, planoHash: estado.planoHash };
    }
    const elenco = lerElenco(raiz), origem = elenco.especialistas.find(e => e.id === m.agente);
    if (!origem) throw new Error('especialista ausente do elenco');
    const escopo = m.escopo === 'read-only' || origem.escopo === 'read-only' ? 'read-only' : 'escreve';
    if (m.escopo === 'escreve' && origem.escopo !== 'escreve') throw new Error('especialista sem permissão de escrita');
    const ramoResultado = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const ramo = ramoResultado.err ? null : ramoResultado.stdout.trim();
    if (ramo !== estado.ramo) throw new Error('ramo mudou desde a abertura');
    if (escopo === 'escreve' && (!ramo || ramo === estado.base)) throw new Error('escrita exige ramo de trabalho diferente da base');
    const fingerprint = await fingerprintDoTrabalho(raiz);
    if (!feitas.length && fingerprint !== estado.aprovacaoDoPlano.fingerprint) throw new Error('árvore mudou desde a assinatura do plano');
    const spec = { ...origem, escopo, perfil: perfilDePapel(origem.papel, elenco.perfis) };
    for (const arquivo of m.arquivos) {
        const verificado = normalizarCaminho(arquivo);
        if (verificado.motivo || verificado.caminho !== arquivo || /[\r\n]/.test(arquivo)) throw new Error(`caminho previsto inseguro: ${verificado.motivo || arquivo}`);
        let atual = raiz;
        for (const parte of arquivo.replace(/\\/g, '/').split('/').filter(Boolean)) {
            atual = join(atual, parte);
            try { if (lstatSync(atual).isSymbolicLink()) throw new Error('symlink no caminho'); }
            catch (e) { if (e.code !== 'ENOENT') throw new Error(`caminho previsto inseguro: ${arquivo}: ${e.message}`); }
        }
    }
    const contrato = contratoParaOsArquivos(raiz, m.arquivos);
    const base = baseParaOPayload(raiz, m.arquivos);
    const criterios = plano.criterios.filter(c => m.criterios.includes(c.id));
    const prompt = promptDoEspecialista({ spec, objetivo: plano.objetivo, microtask: m, criterios,
        contrato: contrato.texto, base, tabelas: escopo === 'escreve' ? blocoDasTabelas(plano, 'construir') : '' });
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || await fingerprintDoTrabalho(raiz) !== fingerprint || !assinaturaDoPlanoVigente({ raiz, id }))
        throw new Error('estado, árvore ou plano mudou durante preparação');
    return { concluido: false, microtask: m, spec, prompt, planoHash: estado.planoHash, fingerprint,
        contrato: { citadas: contrato.citadas, avisos: contrato.avisos }, avisos: [...avaliacao.avisos, ...base.avisos] };
}
