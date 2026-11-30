// Diagnóstico de fases; candidatos não comprovam execução da fase.
import { lerExecucao, lerPlano } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { contextoDaCadeia, fasesAplicaveis } from './cadeia.mjs';
import { dispensasDoPlano } from './dispensa-de-fase.mjs';
import { fingerprintDoTrabalho } from './evidencias.mjs';
import { lerElenco } from './despacho.mjs';
import { runGit } from './git.mjs';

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
    const fases = fasesAplicaveis(ctx, raiz).map(({ fase, motivo }) => {
        const dispensa = dispensas.find(d => d.fase === fase.id) ?? null;
        const candidatas = plano.microtasks.filter(m => {
            const e = elenco.especialistas.find(x => x.id === m.agente);
            return fase.especialista ? m.agente === fase.especialista : !!e && e.papel === fase.papel;
        }).map(m => ({ id: m.id, agente: m.agente, concluida: estado.checkpoint?.feitas?.includes(m.id) === true }));
        return { id: fase.id, rotulo: fase.rotulo, motivo, dispensa, candidatas, conclusaoDaFaseVerificada: false };
    });
    const snapshot = await fingerprintDoTrabalho(raiz);
    const ramoDepois = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const headDepois = estado.baseOrigem === 'indice' ? await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']) : null;
    if (headDepois && (headDepois.err || headDepois.stdout.trim() !== estado.headNaAbertura)) throw new Error('HEAD mudou durante diagnóstico');
    if (snapshot !== fingerprint || ramoDepois.err || ramoDepois.stdout.trim() !== estado.ramo || JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado, árvore, ramo ou plano mudou durante diagnóstico');
    return { id, fingerprint, fases, dispensas, modoSomenteExecucao: process.env.MOTOR_SO_EXECUCAO === '1',
        aviso: 'Candidatas são correspondências por papel ou especialista; não comprovam conclusão das fases nem autorizam certificação.' };
}
