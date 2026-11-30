// Vínculo de resultados ao pedido completo de revisão. Não autentica quem executou
// o Codex; o chamador deve conservar o plano confiável e obter o diff atual do Git.
import { createHash } from 'node:crypto';
import { validarVeredito } from './zambot.mjs';
import { blocosDoPatch, consolidarLotes, lotesDoDiff } from './lotes.mjs';

export function impressaoDoDiff(diff) {
    if (typeof diff?.nomes !== 'string' || typeof diff?.patch !== 'string') throw new Error('diff completo inválido');
    return createHash('sha256').update(JSON.stringify([diff.nomes, diff.patch])).digest('hex');
}

// Um plano confiável é criado a partir do patch completo; qualquer bloco que o
// leitor não saiba delimitar ou nomear interrompe a revisão antes do despacho.
export function prepararGateCodex(diff, { rotulo, limite, maxLotes }) {
    const impressao = impressaoDoDiff(diff);
    if (typeof rotulo !== 'string' || !rotulo.trim() || !Number.isSafeInteger(limite) || limite < 1 || !Number.isSafeInteger(maxLotes) || maxLotes < 1)
        throw new Error('parâmetros do gate inválidos');
    const blocos = blocosDoPatch(diff.patch);
    if (!blocos.length || blocos.map(b => b.texto).join('') !== diff.patch || blocos.some(b => b.caminho === '?' || !/^diff --git a\/[^\s]+ b\/[^\s]+$/m.test(b.texto)))
        throw new Error('patch vazio ou não reconhecido integralmente');
    const cobertura = lotesDoDiff(blocos, { limite, maxLotes, ehTeste: () => false });
    const lotes = cobertura.lotes.map((l, i) => ({ ...l, indice: i + 1 }));
    const plano = { rotulo, impressao, lotes, conjunto: lotes.length > 1 };
    return { plano, cobertura: { naoVistos: cobertura.naoVistos, parciais: cobertura.parciais, producaoNaoVista: cobertura.producaoNaoVista } };
}

export function conferirGateCodex(plano, resultado, diffAtual, ids, cobertura) {
    if (!plano || typeof plano.rotulo !== 'string' || !plano.rotulo.trim() || !Array.isArray(plano.lotes) || !plano.lotes.length)
        throw new Error('plano do gate inválido');
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !id.trim()))
        throw new Error('critérios do gate ausentes ou inválidos');
    if (!cobertura || ['naoVistos', 'parciais', 'producaoNaoVista'].some(k => !Array.isArray(cobertura[k]) || cobertura[k].some(v => typeof v !== 'string' || !v.trim())))
        throw new Error('cobertura do gate ausente ou inválida');
    const fora = new Set([...cobertura.naoVistos, ...cobertura.parciais]);
    if (cobertura.producaoNaoVista.some(v => !fora.has(v))) throw new Error('cobertura de produção inconsistente');
    const indices = plano.lotes.map(l => l?.indice);
    if (indices.some(i => !Number.isSafeInteger(i) || i < 1) || new Set(indices).size !== indices.length)
        throw new Error('índices do plano inválidos ou repetidos');
    if (indices.length > 1 && plano.conjunto !== true) throw new Error('gate em múltiplos lotes exige conjunto');
    if (typeof plano.impressao !== 'string' || plano.impressao !== impressaoDoDiff(diffAtual))
        throw new Error('o diff atual diverge do pedido do gate');
    if (!resultado || typeof resultado !== 'object' || Array.isArray(resultado) || resultado.rotulo !== plano.rotulo || resultado.impressao !== plano.impressao)
        throw new Error('resultado pertence a outra rodada ou diff');
    if (!Array.isArray(resultado.lotes) || resultado.lotes.length !== indices.length)
        throw new Error('resultado sem todos os lotes previstos');
    const porIndice = new Map();
    for (const item of resultado.lotes) {
        if (!item || !indices.includes(item.indice) || porIndice.has(item.indice)) throw new Error('lote desconhecido ou repetido');
        if (item.ok !== true || !item.veredito) throw new Error('lote sem resultado válido');
        porIndice.set(item.indice, validarVeredito(item.veredito, ids));
    }
    const lotes = indices.map(i => ({ indice: i, veredito: porIndice.get(i) }));
    let conjunto = null;
    if (plano.conjunto === true) {
        if (resultado.conjunto?.ok !== true || !resultado.conjunto.veredito) throw new Error('resultado sem passada do conjunto');
        conjunto = validarVeredito(resultado.conjunto.veredito, ids);
    }
    // Até a classificação ser derivada de fonte confiável, qualquer arquivo não
    // visto ou parcial impede aprovação; o chamador não pode declará-lo teste.
    const coberturaSegura = { ...cobertura, producaoNaoVista: [...fora] };
    const veredito = consolidarLotes([...lotes.map(l => l.veredito), ...(conjunto ? [conjunto] : [])], coberturaSegura);
    return { lotes, conjunto, veredito, impressao: plano.impressao };
}
