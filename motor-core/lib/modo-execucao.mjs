import { anotar } from './estado.mjs';
export const VALVULA_SO_EXECUCAO = 'MOTOR_SO_EXECUCAO';
export const FASES_DISPENSADAS = Object.freeze(['desenhar']);
export function soExecucao(env = process.env) {
    return env[VALVULA_SO_EXECUCAO] === '1';
}
export function ligarSoExecucao(env = process.env) {
    env[VALVULA_SO_EXECUCAO] = '1';
    env.MOTOR_SEM_VERMELHO = '1';
    env.MOTOR_SEM_LENTE_MICROTASK = '1';
}
export function faseDispensada(fase, env = process.env) {
    if (!soExecucao(env))
        return false;
    return FASES_DISPENSADAS.includes(String(fase?.id ?? '')) || fase?.papel === 'projetista' || fase?.especialista === 'martins';
}
export function dispensarGateNoModoExecucao(estado, fingerprint, env = process.env) {
  if (!soExecucao(env)) throw new Error('dispensa de gate exige modo so execucao explícito')
    estado.zambot ??= { voltas: 0, ultimaAssinatura: '', historico: [], pendente: null };
    estado.zambot.historico ??= [];
    const ja = [...estado.zambot.historico].reverse().find(h => h.acao === 'seguir' && h.token?.fingerprint === fingerprint);
    if (ja)
        return false;
    estado.zambot.historico.push({
        instante: new Date().toISOString(),
        verdict: 'DISPENSADO',
        criterio: '',
        reason: `GATE DISPENSADO (${VALVULA_SO_EXECUCAO}=1, modo so execucao): nenhum auditor julgou este diff — nem zambot, nem lente, nem passada do conjunto. A dispensa so destrava o fecho no modo explicitamente selecionado; a qualidade e medida fora (gate neutro e juiz cego do laboratorio).`,
        acao: 'seguir',
        correcao: [],
        origem: 'so-execucao',
        token: { fingerprint },
        achados: [],
    });
    estado.status = 'REVIEWED';
    anotar(estado, `gate DISPENSADO nesta arvore (${fingerprint.slice(0, 12)}) pelo modo so execucao (${VALVULA_SO_EXECUCAO}=1) — ninguem julgou o diff; fica no certificado`);
    return true;
}

// Classifica a procedência registrada; não autentica nem valida o veredito.
export function registroDeGateAuditado(registro) {
  return !!registro && typeof registro.origem === 'string' && registro.origem.trim() !== '' && registro.origem !== 'so-execucao' && ['APPROVED', 'CONDITIONAL', 'BLOCKED'].includes(registro.verdict)
}
