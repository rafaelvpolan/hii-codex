import { despacharEspecialista } from './harness.mjs';
import { vereditoDoAgente } from './veredito.mjs';
import { FONTE_DA_BIBLIOTECA, REGRA_DA_CORRECAO, conferirVeredito, renderizarCriterios, schemaDoVeredito } from './zambot.mjs';
export const MARCA_DA_LENTE = 'LENTE DA MICROTASK';
export function promptDaLenteDaMicrotask(p) {
    return [
        `Voce e a ${MARCA_DA_LENTE} — revisor adversarial read-only do motor. Julgue SO o diff da microtask ${p.alvo}, ANTES de a proxima microtask construir em cima dele: defeito achado agora custa um reparo; achado no fim, custa a entrega.`,
        p.porque ? `Por que esta lente roda: ${p.porque}` : `Por que esta lente roda: a microtask cai no gatilho de risco (${p.motivos.slice(0, 4).join('; ')}).`,
        ...(p.foco ? ['', p.foco] : []),
        '',
        renderizarCriterios(),
        '',
        `TAREFA (objetivo da execucao): "${p.objetivo}"`,
        `MICROTASK ${p.alvo}: ${p.titulo}`,
        p.instrucao,
        ...(p.volta > 1 ? ['', p.anteriorSemDiff
                ? `VOLTA ${p.volta}: a volta anterior recebeu o diff vazio e julgou a arvore inteira; o apontamento dela NAO e pendencia desta microtask. Julgue so o diff abaixo.`
                : `VOLTA ${p.volta}: o diff abaixo ja inclui o reparo do apontamento anterior ("${String(p.anterior ?? '').slice(0, 600)}"). Confira se o reparo fechou o achado sem abrir outro.`] : []),
        ...blocoDoQueVemDepois(p.depois, p.vermelho),
        ...(p.tabelas ? ['', p.tabelas] : []),
        '',
        `ARQUIVOS DA MICROTASK:\n${p.nomes || '(nenhum)'}`,
        '',
        `DIFF DA MICROTASK:\n${p.patch || '(sem diff)'}`,
        ...(p.fora?.length ? [`[DIFF CORTADO no teto de ${p.limite} caracteres; fora deste pedido: ${p.fora.join(', ')} — leia no repositorio, sem editar]`] : []),
        '',
        REGRA_DA_CORRECAO,
        FONTE_DA_BIBLIOTECA,
        '',
        'Responda APENAS um JSON em uma unica linha, sem prosa antes ou depois:',
        '{"verdict":"APPROVED|CONDITIONAL|BLOCKED","reason":"o achado, com arquivo e linha — ou por que a microtask fecha","criterio":"id do criterio violado, ou vazio","questions":[]}',
        'Escreva reason em portugues do Brasil.',
    ].join('\n');
}
function blocoDoQueVemDepois(depois, vermelho) {
    if (!depois?.length)
        return [];
    return [
        '',
        'O QUE AS PROXIMAS MICROTASKS DO PLANO FAZEM (nao e desta microtask):',
        ...depois.map(d => `- ${d.id}: ${d.titulo}${d.arquivos.length ? ` — arquivos: ${d.arquivos.slice(0, 20).join(', ')}${d.arquivos.length > 20 ? ` (+${d.arquivos.length - 20})` : ''}` : ''}`),
        ...(vermelho?.length ? [`Vermelho provado de proposito por: ${vermelho.join(', ')} — teste que falha esperando o que uma microtask seguinte cria e a prova do vermelho, nao costura quebrada.`] : []),
        'Arquivo, simbolo ou teste que depende do que uma dessas microtasks vai criar NAO e defeito desta microtask, e nao vira reparo. Aponte so o que ESTA microtask quebrou ou deixou errado no diff dela.',
    ];
}
export async function julgarMicrotask(req) {
    if (req.spec?.escopo !== 'read-only') throw new Error('lente exige escopo read-only')
    const r = await despacharEspecialista({ raiz: req.raiz, spec: req.spec, prompt: req.prompt, dirLog: req.dirLog, rotulo: req.rotulo, schema: schemaDoVeredito(), tetoUsd: req.tetoUsd, dirsDeLeitura: req.dirsDeLeitura, timeoutMs: req.timeoutMs, conterDescendentes: req.conterDescendentes });
    return lerVereditoDaLente(r);
}
export function lerVereditoDaLente(r) {
    if (!r.ok)
        return { r, veredito: null, motivo: r.motivo || (r.timeout ? 'timeout' : `exit=${r.exitCode}`) };
    const { cru, fonte } = vereditoDoAgente(r);
    if (!cru)
        return { r, veredito: null, motivo: 'a lente respondeu sem o JSON do veredito' };
    const c = conferirVeredito(cru);
    if (!c.ok)
        return { r, veredito: null, motivo: `veredito fora do formato (${c.erro})` };
    const inteira = String(cru.reason ?? '').replace(/\s+/g, ' ').trim();
    return { r, veredito: inteira ? { ...c.veredito, reason: inteira } : c.veredito, motivo: '', fonte };
}
export const PREFIXO_DA_LENTE = 'lente-microtask:';
export function planoDaLenteDaMicrotask(p) {
    return JSON.stringify({
        versao: 1,
        tipo: 'lente-da-microtask',
        rotulo: p.rotulo,
        impressao: p.impressao,
        fingerprint: p.fingerprint,
        microtask: p.microtask,
        volta: p.volta,
        label: `${PREFIXO_DA_LENTE}${p.rotulo}`,
        auditor: { id: p.auditor.id, nome: p.auditor.nome ?? p.auditor.id, modelo: p.auditor.perfil?.modelo ?? '', effort: p.auditor.perfil?.effort ?? '', agentType: p.agentType },
        schema: p.schema,
        prompt: p.prompt,
    }, null, 2);
}
export function conferirResultadoDaLente(cru, plano) {
    if (!cru || typeof cru !== 'object')
        throw new Error('o resultado do Workflow nao e um objeto JSON');
    if (cru.rotulo !== plano.rotulo)
        throw new Error(`este resultado e da rodada "${cru.rotulo}" e a rodada aberta da ${MARCA_DA_LENTE} e "${plano.rotulo}" — nao ingiro veredito de outra volta (emita de novo com: hii lente --plano-json)`);
    if (cru.impressao !== plano.impressao)
        throw new Error(`o diff mudou entre emitir o pedido e ingerir o resultado (${cru.impressao} != ${plano.impressao}) — a lente julgou outro diff; emita de novo com: hii lente --plano-json`);
    if (cru.fingerprint !== plano.fingerprint)
        throw new Error(`o fingerprint da arvore mudou entre emitir e ingerir (${String(cru.fingerprint).slice(0, 12)} != ${plano.fingerprint.slice(0, 12)}) — emita de novo com: hii lente --plano-json`);
}
