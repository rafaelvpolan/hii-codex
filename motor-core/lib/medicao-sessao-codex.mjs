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

// Consolida apenas tentativas registradas; chamadas sem checkpoint, condutora,
// gate e filhos não entram. Duplicidade ou parcela desconhecida invalida total.
export function resumirMedicoesDeTentativas(medicoes, problemas = []) {
    if (!Array.isArray(medicoes) || !Array.isArray(problemas)) throw new Error('medições inválidas');
    const erros = [...problemas], sessoes = new Set(), grupos = new Map(), custos = [];
    if (!medicoes.length) erros.push('nenhuma tentativa medida');
    for (const m of medicoes) {
        if (typeof m?.sessao !== 'string' || !m.sessao || sessoes.has(m.sessao)) { erros.push('sessão ausente ou duplicada'); continue; }
        sessoes.add(m.sessao);
        if (!Array.isArray(m.usoPorModelo) || !m.usoPorModelo.length) { erros.push('tokens incompletos'); continue; }
        for (const u of m.usoPorModelo) {
            const campos = ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens'];
            if (typeof u?.modelo !== 'string' || !u.modelo || campos.some(k => typeof u[k] !== 'string' || !/^(?:0|[1-9]\d*)$/.test(u[k]))) { erros.push('tokens inválidos'); continue; }
            if (!grupos.has(u.modelo)) grupos.set(u.modelo, Object.fromEntries(campos.map(k => [k,0n])));
            const g = grupos.get(u.modelo); for (const k of campos) g[k] += BigInt(u[k]);
        }
        custos.push(m.usoPorModelo.length === 1 && m.custoEquivalenteApi?.modelo === m.usoPorModelo[0].modelo ? m.custoEquivalenteApi : null);
    }
    const usoPorModelo = erros.length ? null : [...grupos.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([modelo,g]) => ({modelo,...Object.fromEntries(Object.entries(g).map(([k,v])=>[k,String(v)]))}));
    const completos = !erros.length && custos.length === medicoes.length && custos.every(c => c?.tipo === 'equivalente_api_padrao' && typeof c.modelo === 'string' && typeof c.fonte === 'string' && typeof c.tarifaObservadaEm === 'string' && typeof c.valorUsd === 'string' && /^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(c.valorUsd));
    let valor = 0n;
    if (completos) for (const c of custos) { const [inteiro, frac=''] = c.valorUsd.split('.'); valor += BigInt(inteiro)*100000000n + BigInt(frac.padEnd(8,'0') || '0'); }
    const inteiro = valor/100000000n, frac = String(valor%100000000n).padStart(8,'0').replace(/0+$/,'');
    return { completoTentativasRegistradas:!erros.length, usoPorModelo, equivalenteApi:completos ? {valorUsd:frac ? `${inteiro}.${frac}` : `${inteiro}`, componentes:custos} : null, problemas:erros };
}

export function medirTentativasRegistradas({ raiz, id, diretorio }) {
    const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!assinaturaDoPlanoVigente({ raiz, id })) throw new Error('medição exige plano assinado vigente');
    const tentativas = estado.checkpoint?.tentativas;
    if (!Array.isArray(tentativas)) throw new Error('checkpoint sem tentativas verificáveis');
    const medicoes = [], problemas = [];
    for (const t of tentativas) {
        if (typeof t?.id !== 'string' || !t.id) { problemas.push('tentativa sem identificador'); continue; }
        try { medicoes.push(medirSessaoDaTentativa({raiz,id,tentativaId:t.id,diretorio})); }
        catch (e) { problemas.push(`tentativa ${t.id}: ${e.message}`); }
    }
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({raiz,id})) throw new Error('estado ou plano mudou durante a medição');
    return {execucao:id, tentativasRegistradas:tentativas.length, tentativasMedidas:medicoes.length, ...resumirMedicoesDeTentativas(medicoes,problemas), incluiCondutora:false, incluiSessoesFilhas:false, incluiFalhasNaoRegistradas:false};
}
