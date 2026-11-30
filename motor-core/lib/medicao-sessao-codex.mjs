// Mede apenas uma tentativa identificada no estado do motor; não descobre filhos.
import { lerExecucao } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { medirSessaoDescoberta } from '../../lib/sessoes-codex.mjs';

export function medirSessaoDaTentativa({ raiz, id, tentativaId, diretorio }) {
    if (typeof tentativaId !== 'string' || !tentativaId) throw new Error('identificador da tentativa obrigatório');
    const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!assinaturaDoPlanoVigente({ raiz, id })) throw new Error('medição exige plano assinado vigente');
    const tentativas = (estado.checkpoint?.tentativas ?? []).filter(t => t?.id === tentativaId);
    if (tentativas.length !== 1) throw new Error('tentativa ausente ou ambígua');
    const t = tentativas[0];
    if (t.planoHash !== estado.planoHash || typeof t.checkoutDespacho !== 'string' || typeof t.sessionId !== 'string') throw new Error('tentativa sem vínculo de plano, checkout ou sessão');
    const resultado = medirSessaoDescoberta({ diretorio, sessao:t.sessionId, checkout:t.checkoutDespacho, checkoutEncerrado:true });
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado ou plano mudou durante a medição');
    return { execucao:id, tentativa:tentativaId, ...resultado, autoriaVerificada:false, incluiSessoesFilhas:false };
}
