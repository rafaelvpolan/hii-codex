// Preparação verificável: ainda não executa nem altera o checkout.
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { dentroDoWriteSet, normalizarCaminho } from './operacoes-de-arquivo.mjs';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente, avaliarRascunho } from './plano-codex.mjs';
import { lerElenco, perfilDePapel } from './despacho.mjs';
import { contratoParaOsArquivos } from './contrato-do-repo.mjs';
import { baseParaOPayload } from './base.mjs';
import { blocoDasTabelas } from './risco.mjs';
import { despacharEspecialista, promptDoEspecialista } from './harness.mjs';
import { escreverAtomico, fingerprintDoTrabalho } from './evidencias.mjs';
import { runGit } from './git.mjs';
import { ancorarOnda, abrirIsolamento, limparIsolamento, pedacoDaMicrotask } from './isolamento.mjs';
import { preChecarMicrotask } from './pre-checagem.mjs';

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
    if (tentativas.some(t => ['executando', 'proposta'].includes(t?.estado))) throw new Error('já há microtask em execução ou proposta pendente');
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

function exigirForaDoCheckout(raiz, diretorio) {
    const rel = relative(realpathSync(raiz), realpathSync(diretorio));
    if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\')))
        throw new Error('logs e worktrees temporários devem ficar fora do checkout');
}

// Produz uma proposta isolada, sem aplicar patch ou fechar a microtask.
export async function despacharMicrotaskIsolada({ raiz, id, dirLog }) {
    exigirForaDoCheckout(raiz, dirLog); exigirForaDoCheckout(raiz, tmpdir());
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'despachar');
    let isolamento, log;
    try {
        const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
        const preparado = await prepararProximaMicrotask({ raiz, id });
        if (preparado.concluido) throw new Error('nenhuma microtask pendente');
        if (preparado.spec.escopo !== 'escreve') throw new Error('despacho isolado de leitura ainda não está integrado');
        const ancora = await ancorarOnda(raiz);
        const arvore = await runGit(raiz, ['rev-parse', '--verify', `${ancora}^{tree}`]);
        if (arvore.err || createHash('sha256').update(arvore.stdout.trim()).digest('hex') !== preparado.fingerprint)
            throw new Error('árvore mudou antes do isolamento');
        isolamento = await abrirIsolamento(raiz, id, [preparado.microtask.id], ancora);
        const posto = isolamento.postos[0];
        const r = await despacharEspecialista({ raiz: posto.dir, cwd: posto.dir, dirLog, spec: preparado.spec, prompt: preparado.prompt,
            rotulo: `microtask-${preparado.microtask.id}` });
        log = r.log;
        if (!r.ok) throw new Error(`despacho falhou: ${r.motivo || 'sem resultado'}`);
        const pedaco = await pedacoDaMicrotask(posto, ancora);
        if (pedaco.vazio) throw new Error('especialista não produziu alteração rastreável');
        const nomes = await runGit(posto.dir, ['diff', '--cached', '--name-only', '-z', '--no-renames', ancora]);
        if (nomes.err) throw new Error('não foi possível verificar arquivos alterados');
        const tocados = nomes.stdout.split('\0').filter(Boolean);
        if (!tocados.length || tocados.some(c => !dentroDoWriteSet(c, preparado.microtask.arquivos))) throw new Error('despacho alterou arquivo fora do conjunto previsto');
        for (const caminho of tocados) {
            const itens = await runGit(posto.dir, ['ls-files', '-s', '-z', '--', `:(literal)${caminho}`]);
            if (itens.err || itens.stdout.split('\0').filter(Boolean).some(l => !/^100(?:644|755) [a-f0-9]+ 0\t/.test(l)))
                throw new Error('despacho produziu arquivo especial ou índice inválido');
        }
        const plano = lerPlano(dir, estado.planoRevisao).plano;
        const prechecagem = await preChecarMicrotask({ raiz: posto.dir, criterios: plano.criterios, microtask: { ...preparado.microtask, escopo: preparado.spec.escopo }, tocados });
        const depoisDaChecagem = await pedacoDaMicrotask(posto, ancora);
        if (depoisDaChecagem.patch !== pedaco.patch) throw new Error('pré-checagem alterou a proposta; execute-a novamente');
        const estadoDaChecagem = prechecagem.rodados.some(x => !x.ok) || prechecagem.inconclusivos.length ? 'reprovada' :
            !prechecagem.rodados.length ? 'não executada' : prechecagem.pulados.length ? 'incompleta' : 'executada';
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || await fingerprintDoTrabalho(raiz) !== preparado.fingerprint || !assinaturaDoPlanoVigente({ raiz, id }))
            throw new Error('estado, árvore ou plano mudou durante o despacho');
        const patchHash = createHash('sha256').update(pedaco.patch).digest('hex');
        const patchArquivo = join(dirLog, `proposta-${randomUUID()}.patch`);
        escreverAtomico(patchArquivo, pedaco.patch);
        const tentativa = { id: randomUUID(), microtask: preparado.microtask.id, estado: 'proposta', planoHash: preparado.planoHash,
            fingerprint: preparado.fingerprint, ancora, arquivos: tocados, patchArquivo, patchHash, log: r.log, prechecagem: { estado: estadoDaChecagem, ...prechecagem },
            usage: r.usage, sessionId: r.sessionId, modeloSolicitado: r.modeloSolicitado, ms: r.ms, custoEquivalenteApi: r.custoEquivalenteApi };
        estado.checkpoint.tentativas.push(tentativa);
        salvarExecucao(dir, estado);
        if (!lerExecucao(raiz, id).estado.checkpoint.tentativas.some(t => t.id === tentativa.id)) throw new Error('proposta não foi persistida');
        return tentativa;
    } catch (e) { if (log && !e.log) e.log = log; throw e; }
    finally {
        try { if (isolamento) await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
        finally { soltarTravaDoLaco(dir); }
    }
}
