import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ_MOTOR } from './estado.mjs';
export const MAX_REAJUSTE = Number(process.env.MOTOR_REAJUSTE_RETRIES ?? 2);
export const LIMITE_DO_DIFF = Number(process.env.MOTOR_GATE_DIFF_LIMIT ?? 60000);
export function maxDeReparo() {
    const n = Number(process.env.MOTOR_REPARO_VOLTAS);
    return Number.isInteger(n) && n >= 0 ? n : 2;
}
export const CORRECAO_PADRAO = Object.freeze(['c-erro', 'c-costura', 'c-guarda-vazia', 'c-concorrencia', 'c-regressao-base', 'c-contrato-consumidor']);
export const REGRA_DA_CORRECAO = [
    'ACHADO DE CORRECAO OBRIGA REPARO: perda de dado ou de mudanca, corrida, erro silenciado, guarda que vira no-op, regressao de contrato da base, retry ou fila que esgota e descarta. Cite em "criterio" o id da classe marcada [correcao] acima — o motor manda o achado de volta ao reparador MESMO com o veredito CONDITIONAL, e o fecho fica recusado enquanto ele estiver aberto.',
    'CLASSE DE CORRECAO descreve defeito de comportamento no codigo, com cenario e evidencia. Lacuna de teste, documentacao e melhoria, por si so, nao levam classe de correcao; se revelarem defeito, descreva e fundamente o defeito. Nao mascare uma contradicao entre gravidade e classe: relate a incerteza para revisao.',
    'CONDITIONAL sem id de correcao so para DECISAO DE PRODUTO ou duvida genuina SEM defeito: ela vai em "questions". Achado de correcao nunca sai como "pergunta para o PR".',
    'O COLCHETE NO REASON MARCA ACHADO: escreva "[c-erro]" (o id entre colchetes) so quando o codigo VIOLA o criterio. Para dizer que conferiu um criterio, escreva sem colchete ("conferi c-erro e c-costura: nada a apontar") — colchete usado para dizer que conferiu vira reparo sem o que mudar.',
].join('\n');
export const FONTE_DA_BIBLIOTECA = 'FONTE DA BIBLIOTECA: primitiva de concorrencia de biblioteca (BullMQ: retry, attempts, removeOnFail, moveToDelayed, DelayedError, lock; ioredis: SET NX/PX, WATCH/MULTI; TypeORM: transacao, lock otimista/pessimista, isolamento) e conferida no codigo-fonte INSTALADO em node_modules antes de decidir — leia o arquivo e cite o caminho e a versao (o "version" do package.json do pacote). Memoria de como a API se comporta nao e evidencia.';
export const REGRA_DO_APRENDIZADO = 'APRENDIZADO: se um achado revela um PADRAO que valeria como instrucao para quem escreve codigo NESTE repositorio nas proximas tarefas (nao so neste diff), escreva no reason: [→ instrução] <a instrucao, em uma frase>. O motor a guarda para este repositorio e a poe no pedido dos proximos especialistas.';
export function arquivoDeCriterios() {
    return process.env.MOTOR_CRITERIOS_FILE || join(RAIZ_MOTOR, 'config', 'review-criteria.json');
}
export function lerCriterios() {
    const caminho = arquivoDeCriterios();
    if (!existsSync(caminho))
        throw new Error(`review-criteria.json nao encontrado em ${caminho} — o zambot nao julga sem criterio escrito`);
    let cru;
    try {
        cru = JSON.parse(readFileSync(caminho, 'utf8'));
    }
    catch (e) {
        throw new Error(`review-criteria.json ilegivel (${String(e && e.message)})`);
    }
    const criterios = cru.criterios ?? [];
    if (!criterios.length)
        throw new Error('review-criteria.json sem criterio nenhum — lista vazia deixaria o gate sem regra');
    for (const c of criterios) {
        if (!c.id || !c.checa)
            throw new Error(`criterio sem id ou sem "checa": ${JSON.stringify(c).slice(0, 120)}`);
    }
    return { versao: cru.versao ?? 0, criterios, cenarios: cru.matrizDeCenario?.obrigatorios ?? [] };
}
export function idsDeCriterio(c = lerCriterios()) {
    return c.criterios.map(x => x.id);
}
export function classesDeCorrecao(c = lerCriterios()) {
    if (!c.criterios.some(x => x.classe))
        return [...CORRECAO_PADRAO];
    return c.criterios.filter(x => x.classe === 'correcao').map(x => x.id);
}
export function normalizarId(s) {
    return String(s ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim()
        .replace(/^[[({"'`]+/, '')
        .replace(/[\])}"'`.:]+$/, '')
        .replace(/_/g, '-')
        .trim();
}
const idsDoTexto = texto => String(texto ?? '').split(/[,;\s]+/).map(normalizarId).filter(Boolean);
const DEPOIS_DO_COLCHETE_BENIGNO = /^(?:\s*(?:[,;:\-—–]|\be\b|\[\s*c[-_][^\]\s]{1,40}\s*\]))*\s*(?:(?:esta|estao|ficou|ficaram|foi|foram|tudo|todos|todas|conferido|conferidos|conferida|conferidas)\s+)*(?:ok\b|okay\b|n\/?a\b|nao se aplica|nada a apontar|sem achado|sem problema|nenhum achado|nenhum problema|coberto|cobertos|correto|corretos|atendido|atendidos|respeitado|respeitados|preservado|preservada|preservados|preservadas)/;
const ANTES_DO_COLCHETE_BENIGNO = /(?:sem achados?|nada a apontar|nenhum achado|nao ha achado|sem problemas?)\s+(?:(?:de|em|para|no|na|quanto a)\s+)?$/;
function idsEntreColchetes(texto) {
    const s = String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const ids = [];
    for (const m of s.matchAll(/\[\s*(c[-_][^\]\s]{1,40})\s*\]/g)) {
        const fim = m.index + m[0].length;
        if (DEPOIS_DO_COLCHETE_BENIGNO.test(s.slice(fim, fim + 240)) || ANTES_DO_COLCHETE_BENIGNO.test(s.slice(Math.max(0, m.index - 60), m.index)))
            continue;
        ids.push(normalizarId(m[1]));
    }
    return ids.filter(Boolean);
}
const aprovou = v => String(v?.verdict ?? '').trim().toUpperCase() === 'APPROVED';
export function idsDeCorrecao(veredito, classes = classesDeCorrecao()) {
    const citados = [
        idsDoTexto(veredito?.criterio),
        aprovou(veredito) ? [] : idsEntreColchetes(veredito?.reason),
        ...(veredito?.porLente ?? []).flatMap(l => [idsDoTexto(l.criterio), aprovou(l) ? [] : idsEntreColchetes(l.reason)]),
    ].flat();
    const validas = classes.map(normalizarId);
    return [...new Set(citados.filter(id => validas.includes(id)))];
}
export function renderizarCriterios(c = lerCriterios()) {
    const correcao = classesDeCorrecao(c);
    return [
        `CRITERIO DE REVISAO (config/review-criteria.json v${c.versao}) — julgue contra ISTO, nao por impressao:`,
        ...c.criterios.map(x => `- [${x.id}]${correcao.includes(x.id) ? ' [correcao]' : ''} ${x.titulo}: ${x.checa}`),
        '',
        'MATRIZ DE CENARIO — o teste da feature precisa cobrir:',
        ...c.cenarios.map(x => `- [${x.id}] ${x.cenario} (${x.quando})`),
        '',
        'Ao reprovar, cite o id do criterio violado (ex: c-erro). Reprovacao sem id nao diz ao implementador o que consertar.',
    ].join('\n');
}
export function promptDoZambot(objetivo, diff, extra = {}) {
    return [
        'Voce e o ZAMBOT — revisor adversarial read-only. Revise o diff ACUMULADO abaixo (toda a cadeia de alteracoes da branch vs a base) contra a tarefa e o criterio escrito.',
        renderizarCriterios(extra.criterios),
        `TAREFA (objetivo da execucao): "${objetivo}"`,
        '',
        ...(extra.tabelas ? [extra.tabelas, ''] : []),
        `ARQUIVOS ALTERADOS:\n${diff.nomes || '(nenhum)'}`,
        '',
        `DIFF:\n${diff.patch || '(sem diff vs a base)'}`,
        '',
        REGRA_DA_CORRECAO,
        FONTE_DA_BIBLIOTECA,
        REGRA_DO_APRENDIZADO,
        '',
        'Emita 1-3 PERGUNTAS que forcem o revisor humano a LER o diff antes do merge (anti-rendicao-cognitiva) — coisas que so quem leu o diff sabe responder.',
        'QUEM RESPONDE NAO ESCREVEU O CODIGO e nao executou nada: e um revisor que so tem o diff e o resultado na frente. Nunca pergunte "voce rodou X?", "voce testou Y?" nem "voce conferiu Z?".',
        'Pergunte sobre o que esta NO DIFF: uma escolha que pode estar errada, uma duplicacao, uma dependencia que o codigo usa e o diff nao adiciona, um efeito colateral que o objetivo nao pediu.',
        'Cada pergunta vem com 2 a 4 OPCOES de resposta CONCRETAS, escritas por voce a partir do que viu no diff. "sim/nao" nao serve.',
        'Responda APENAS um JSON em uma unica linha, sem prosa antes ou depois:',
        '{"verdict":"APPROVED|CONDITIONAL|BLOCKED","reason":"motivo curto","criterio":"id do criterio violado, ou vazio","questions":[{"q":"pergunta","opcoes":["resposta possivel A","resposta possivel B"]}]}',
        'Escreva reason e questions em portugues do Brasil.',
        'BLOCKED para defeito real/regressao/violacao de alta confianca. Em duvida se HA defeito, CONDITIONAL sem id de correcao e com a pergunta; achado de correcao, com o id, volta ao reparador em qualquer veredito.',
    ].join('\n');
}
export const VEREDITOS = Object.freeze(['APPROVED', 'CONDITIONAL', 'BLOCKED']);
const escaparRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function padraoDeIds(ids) {
    const um = `(?:${ids.map(escaparRegex).join('|')})`;
    return `\\s*${um}(?:\\s*[,;\\s]\\s*${um})*\\s*`;
}
export function schemaDoVeredito(ids = idsDeCriterio(), opcoes = {}) {
  return { type: 'object', properties: { verdict: { type: 'string', enum: [...VEREDITOS] }, reason: { type: 'string' }, criterio: { type: 'string', description: `IDs permitidos: ${ids.join(', ')}. ${opcoes.blockedSemCriterio ? 'Use quando aplicável.' : 'Em BLOCKED cite ao menos um ID.'}` }, questions: { type: 'array', items: { type: 'object', properties: { q: { type: 'string' }, opcoes: { type: 'array', items: { type: 'string' } } }, required: ['q','opcoes'], additionalProperties: false } } }, required: ['verdict','reason','criterio','questions'], additionalProperties: false }
}
export function schemaDasLentes(ids = idsDeCriterio()) {
    return schemaDoVeredito(ids, { blockedSemCriterio: true });
}
export function normalizarVeredito(v) {
    const u = String(v ?? '').trim().toUpperCase();
    if (u === 'BLOCKED' || u === 'APPROVED')
        return u;
    return 'CONDITIONAL';
}
export function assinaturaDeVeredicto(texto) {
    return String(texto || '').toLowerCase().replace(/\s+/g, ' ').trim();
}
export function decidirPeloVeredito(estado, veredito, opcoes = {}) {
    const original = typeof veredito?.verdict === 'string' ? veredito.verdict.trim().toUpperCase() : '';
    if (!VEREDITOS.includes(original)) return { acao: 'parar', motivo: 'veredito ausente ou invalido', correcao: [] };
    const verdict = opcoes.bloqueioSoDecidido ? 'CONDITIONAL' : normalizarVeredito(veredito.verdict);
    let correcao = [];
    if (Array.isArray(opcoes.correcao))
        correcao = [...opcoes.correcao];
    else
        try {
            correcao = idsDeCorrecao(veredito);
        }
        catch {
            correcao = idsDeCorrecao(veredito, [...CORRECAO_PADRAO]);
        }
    if (veredito.coberturaIncompleta) return { acao: 'parar', motivo: 'gate nao cobriu toda a producao; execute novamente com cobertura completa', correcao };
    const aceitaAberto = typeof opcoes.aceitaAberto === 'boolean' ? opcoes.aceitaAberto : process.env.MOTOR_ACHADO_ABERTO_OK === '1';
    if (verdict !== 'BLOCKED' && (!correcao.length || aceitaAberto))
        return { acao: 'seguir', motivo: veredito.reason || verdict, correcao: aceitaAberto ? correcao : [] };
    const assinatura = assinaturaDeVeredicto(veredito.reason);
    if (assinatura && assinatura === estado.zambot.ultimaAssinatura) {
        return { acao: 'parar', motivo: `o zambot reprovou com o MESMO motivo em duas voltas seguidas (sem progresso): ${veredito.reason}`, correcao };
    }
    const teto = correcao.length ? maxDeReparo() : MAX_REAJUSTE;
    if (estado.zambot.voltas >= teto) {
        return { acao: 'parar', motivo: correcao.length ? `achado de correcao (${correcao.join(', ')}) ainda aberto depois de ${teto} volta(s) de reparo (MOTOR_REPARO_VOLTAS): ${veredito.reason}` : `esgotou ${teto} reajuste(s) sem aprovacao: ${veredito.reason}`, correcao };
    }
    return { acao: 'corrigir', motivo: veredito.reason, correcao };
}
export function validarVeredito(veredito, ids = idsDeCriterio()) {
    if (!veredito || typeof veredito !== 'object')
        throw new Error('veredito precisa ser um objeto JSON');
    const original = typeof veredito.verdict === 'string' ? veredito.verdict.trim().toUpperCase() : '';
    if (!VEREDITOS.includes(original)) throw new Error('veredito ausente ou invalido');
    const verdict = normalizarVeredito(original);
    const reason = String(veredito.reason ?? '').replace(/\s+/g, ' ').trim();
    if (!reason)
        throw new Error('veredito sem "reason"');
    const citados = idsDoTexto(veredito.criterio);
    const desconhecidos = citados.filter(c => !ids.includes(c));
    if (verdict === 'BLOCKED') {
        if (!citados.length)
            throw new Error('BLOCKED sem "criterio": cite o id do criterio violado (ex: c-erro)');
        if (!citados.some(c => ids.includes(c))) {
            throw new Error(`nenhum criterio citado existe em review-criteria.json: ${citados.join(', ')} (validos: ${ids.join(', ')})`);
        }
    }
    const criterio = citados.filter(c => ids.includes(c)).join(', ');
    const questions = Array.isArray(veredito.questions) ? veredito.questions.slice(0, 3).map(q => ({
        q: String(q?.q ?? '').replace(/\s+/g, ' ').trim().slice(0, 240),
        opcoes: (Array.isArray(q?.opcoes) ? q.opcoes : []).map(o => String(o).replace(/\s+/g, ' ').trim().slice(0, 120)).filter(Boolean).slice(0, 4),
    })).filter(q => q.q) : [];
    return { verdict, reason: reason.slice(0, 240), criterio, questions, ...(desconhecidos.length ? { criteriosIgnorados: desconhecidos } : {}) };
}
export function conferirVeredito(veredito, ids = idsDeCriterio()) {
    try {
        return { ok: true, veredito: validarVeredito(veredito, ids) };
    }
    catch (e) {
        return { ok: false, erro: e instanceof Error ? e.message : String(e) };
    }
}
