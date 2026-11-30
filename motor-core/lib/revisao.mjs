import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { blocoDoContrato, despacharEspecialista } from './harness.mjs';
import { lerElenco, perfilDaLente } from './despacho.mjs';
import { FONTE_DA_BIBLIOTECA, REGRA_DA_CORRECAO, renderizarCriterios, schemaDasLentes } from './zambot.mjs';
export const MAX_LENTES = Number(process.env.MOTOR_MAX_LENTES ?? 4);
if (!Number.isSafeInteger(MAX_LENTES) || MAX_LENTES < 1) throw new Error('MOTOR_MAX_LENTES deve ser um inteiro positivo')
export const TODAS_AS_LENTES = [
    {
        id: 'qualidade',
        especialista: 'lattes',
        sempre: true,
        criterio: true,
        contrato: true,
        pergunta: 'Julgue o diff contra o CRITERIO ESCRITO e contra o CONTRATO do repositorio abaixo. Reprove citando o id do criterio, ou a secao do contrato quando for ela.',
    },
    {
        id: 'seguranca',
        especialista: 'vital',
        quando: 'auth|login|senha|password|token|credencial|payment|pagamento|checkout|\\.env|secret|webhook|upload|permiss|session|cookie|jwt|oauth',
        criterio: false,
        contrato: false,
        pergunta: 'Nomeie a AMEACA CONCRETA deste diff: injecao, IDOR, mass assignment, SSRF, segredo em log, autorizacao ausente, validacao de entrada que falta. A AUSENCIA tambem conta — endpoint novo sem checagem de permissao nao tem linha para citar e e achado do mesmo jeito.',
    },
    {
        id: 'arquitetura',
        especialista: 'lina',
        sempre: true,
        criterio: false,
        contrato: true,
        pergunta: 'Julgue ESTRUTURA contra o CONTRATO deste repositorio, quando ele disser algo: acoplamento novo, detalhe de implementacao vazando entre camadas, nivel de abstracao errado, duplicacao do que ja existe, arquivo virando monolito, e costura — a mudanca desfez o que ja funcionava? Nao comente estilo nem nome de variavel.',
    },
    {
        id: 'dados',
        especialista: 'guarani',
        quando: '(?:^|/)migrations?/|\\.sql$|(?:^|/)schema\\.|\\.entity\\.[a-z]+$|(?:^|/)repositor(?:y|ies)/',
        criterio: false,
        contrato: true,
        pergunta: 'Julgue a camada de DADOS: migration sem volta, coluna alterada sem plano de compatibilidade, query nova sem o indice que ela exige, N+1, transacao faltando, e dado de cliente indo para log. ORACULO REAL: regra de conversao ou arredondamento citada como oraculo (Intl, PHP, o proprio MySQL) tem de ter sido EXECUTADA no oraculo real antes de virar codigo — porte nao conta; paridade sem dois oraculos independentes ou teste diferencial, ou comparador que porta o mesmo modelo do codigo sob teste, e achado de correcao; o veredito de paridade declara os regimes que a base nao exercita. Nao comente estilo.',
    },
    {
        id: 'design-system',
        especialista: 'bulcao',
        quando: '\\.(?:tsx|jsx|vue|scss|sass|css)$|^(?!.*(?:/vendors?/|/dist/|/build/|/node_modules/)).*(?:^|/)src/.*\\.(?:js|mjs)$',
        criterio: false,
        contrato: true,
        pergunta: 'Julgue o FRONT contra o design system deste projeto: cor, espacamento ou tipografia fora do token; componente novo que duplica um que ja existe; estado dentro da View; acessibilidade (foco visivel, rotulo, contraste). Nao comente logica de negocio.',
    },
];
export function lentesPara(arquivos) {
    const escolhidas = TODAS_AS_LENTES.filter(l => l.sempre || (l.quando && arquivos.some(a => new RegExp(l.quando, 'i').test(a))));
    return { lentes: escolhidas.slice(0, MAX_LENTES), cortadas: escolhidas.slice(MAX_LENTES).map(l => l.id) };
}
// As referências compartilhadas são lidas do pacote, não do repositório revisado.
export function criteriosHistoricosDaLente(id) {
    if (!/^[a-z-]+$/.test(id ?? '')) return '';
    const texto = readFileSync(new URL('../../skills/hii-review-pr/references/criterios-da-arena.md', import.meta.url), 'utf8');
    const inicio = `<!-- lente:${id} -->`, fim = `<!-- /lente:${id} -->`;
    const a = texto.indexOf(inicio), b = texto.indexOf(fim);
    if (a < 0 || b < a || texto.indexOf(inicio, a + inicio.length) >= 0 || texto.indexOf(fim, b + fim.length) >= 0) return '';
    return texto.slice(a + inicio.length, b).trim();
}
export function promptDaLente(lente, objetivo, diff, contrato = '', jaComentado = '') {
    return [
        'Revisao read-only do diff abaixo. A sua dimensao de revisao vem DEPOIS do diff.',
        '',
        `TAREFA (objetivo da entrega): "${objetivo}"`,
        '',
        `ARQUIVOS ALTERADOS:\n${diff.nomes || '(nenhum)'}`,
        '',
        `DIFF:\n${diff.patch || '(sem diff vs a base)'}`,
        '',
        jaComentado || '',
        `Voce e uma LENTE de revisao read-only: ${lente.id}.`,
        lente.pergunta,
        criteriosHistoricosDaLente(lente.id),
        lente.id === 'dados' ? readFileSync(new URL('../../skills/hii-review-pr/references/arquitetura-de-dados.md', import.meta.url), 'utf8') : '',
        lente.criterio ? renderizarCriterios() : '',
        lente.contrato && contrato ? blocoDoContrato(contrato) : '',
        '',
        REGRA_DA_CORRECAO,
        FONTE_DA_BIBLIOTECA,
        '',
        'Reporte TUDO que voce vir na SUA dimensao; a filtragem por severidade e feita depois, por codigo. Nao seja conservador para "nao incomodar".',
        'Emita 1-2 PERGUNTAS que forcem o revisor humano a LER o diff — coisas que so quem leu sabe responder. Quem responde nao escreveu o codigo e nao rodou nada: nunca pergunte "voce testou X?".',
        'Responda APENAS um JSON em uma unica linha, sem prosa antes ou depois:',
        '{"verdict":"APPROVED|CONDITIONAL|BLOCKED","reason":"o que voce achou, completo","criterio":"id do criterio violado quando houver, ou vazio","questions":[{"q":"pergunta","opcoes":["resposta possivel A","resposta possivel B"]}]}',
        'Escreva reason e questions em portugues do Brasil.',
        'BLOCKED apenas para defeito real de alta confianca na SUA dimensao. Em duvida, CONDITIONAL.',
    ].filter(Boolean).join('\n');
}
export async function despacharLentes(req) {
    const elenco = lerElenco(req.raizDasRegras ?? req.raiz);
    const schema = req.schema === undefined ? schemaDasLentes() : req.schema;
    const alvos = (req.lentes ?? TODAS_AS_LENTES).map(lente => {
        const base = elenco.especialistas.find(e => e.id === lente.especialista);
        if (!base)
            throw new Error(`lente ${lente.id} aponta especialista "${lente.especialista}" que nao existe no elenco`);
        return { lente, spec: { ...base, nome: base.nome ?? base.id, area: `revisao: ${lente.id}`, escopo: 'read-only', perfil: perfilDaLente(lente, elenco) } };
    });
    if (!alvos.length)
        return [];
    const rodar = async ({ lente, spec }, aoPrimeiraResposta) => {
        const r = await despacharEspecialista({
            raiz: req.raiz,
            spec,
            prompt: promptDaLente(lente, req.objetivo, lente.diff ?? req.diff, req.contrato ?? '', req.jaComentado ?? ''),
            dirLog: join(req.dir, 'agentes'),
            rotulo: `${req.rotulo}-${lente.id}`,
            emBloco: true,
            schema,
            tetoUsd: req.tetoUsd,
            aoPrimeiraResposta,
            contrato: req.contrato ?? '',
            ...(req.raizDasRegras ? { raizDasRegras: req.raizDasRegras } : {}),
            ...(req.semMcp ? { semMcp: req.semMcp } : {}),
            ...(req.dirsDeLeitura?.length ? { dirsDeLeitura: req.dirsDeLeitura } : {}),
        });
        req.aoTerminar?.(lente, spec, r);
        return { lente, spec, r };
    };
    // O adaptador Codex não emite o sinal de aquecimento do cache; rode as lentes em paralelo.
    const saidas = await Promise.allSettled(alvos.map(alvo => rodar(alvo)));
    return saidas.map((s, i) => s.status === 'fulfilled' ? s.value : {
        lente: alvos[i].lente, spec: alvos[i].spec,
        r: { ok: false, exitCode: null, ms: 0, custoUsd: null, turnos: 0, ferramentas: 0, texto: '', log: '', timeout: false, erro: String(s.reason?.message ?? s.reason) },
    });
}
export function juntarLentes(vistos) {
  if (!Array.isArray(vistos) || !vistos.length || vistos.some(v => !v?.lente?.id || !['APPROVED','CONDITIONAL','BLOCKED'].includes(v?.veredito?.verdict))) throw new Error('lentes ausentes ou veredito inválido');
    const bloqueia = vistos.filter(v => v.veredito.verdict === 'BLOCKED');
    const condicional = vistos.filter(v => v.veredito.verdict === 'CONDITIONAL');
    const relevantes = bloqueia.length ? bloqueia : condicional.length ? condicional : vistos;
    const ids = new Set();
    for (const v of bloqueia) {
        const citados = String(v.veredito.criterio || '').split(/[,;\s]+/).filter(Boolean);
        if (citados.length)
            citados.forEach(c => ids.add(c));
        else
            ids.add(`lente:${v.lente.id}`);
    }
    return {
        verdict: bloqueia.length ? 'BLOCKED' : condicional.length ? 'CONDITIONAL' : 'APPROVED',
        reason: relevantes.map(v => `[${v.lente.id}] ${v.veredito.reason}`).join(' · '),
        criterio: [...ids].join(', '),
        questions: vistos.flatMap(v => v.veredito.questions ?? []).slice(0, 3),
        porLente: vistos.map(v => ({ lente: v.lente.id, verdict: v.veredito.verdict, reason: v.veredito.reason, criterio: v.veredito.criterio })),
    };
}

// Lentes que não julgaram não podem ser descritas como cobertura completa.
export function marcarLentesAusentes(veredito, ausentes) {
  if (!Array.isArray(ausentes)) throw new Error('lista de lentes ausentes inválida')
  if (!ausentes.length) return veredito
  return { ...veredito, coberturaIncompleta: true, verdict: veredito.verdict === 'APPROVED' ? 'CONDITIONAL' : veredito.verdict, reason: `${veredito.reason} · lentes sem julgamento: ${ausentes.join(', ')}` }
}

// Aprender exige evidência de todas as lentes esperadas e cobertura completa.
export function podePromoverAprendizado(via, registros, ausentes, coberturaIncompleta) {
  return via === 'lentes' && Array.isArray(registros) && registros.length > 0 && Array.isArray(ausentes) && ausentes.length === 0 && coberturaIncompleta !== true && registros.every(r => r?.ok === true && r.fonte === 'structured_output')
}
