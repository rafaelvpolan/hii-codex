// Assinatura opcional de uma árvore. A posse da chave não prova, por si só,
// quem controlava o terminal nem substitui autorização de outras ações.
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { assinarAval, assinaturaConfere } from './chave-humana.mjs';
import { capturarDiffGate } from './gate-codex.mjs';

function contexto(execucao, raiz, baseArvore) {
    if (typeof execucao !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(execucao)) throw new Error('id de execução inválido');
    return createHash('sha256').update(JSON.stringify(['hii-codex/aval/v1', execucao, realpathSync(raiz), baseArvore])).digest('hex');
}

export async function assinarArvoreCodex({ execucao, raiz, base, chave }, opcoes = {}) {
    if (!chave?.id || !chave?.publica) throw new Error('chave de assinatura ausente');
    const antes = await capturarDiffGate(raiz, base);
    const compromisso = contexto(execucao, raiz, antes.baseArvore);
    const assinatura = await assinarAval({ chave, execucao: compromisso, fingerprint: antes.fingerprint }, opcoes);
    const depois = await capturarDiffGate(raiz, base);
    if (depois.arvore !== antes.arvore || depois.baseArvore !== antes.baseArvore) throw new Error('árvore mudou durante assinatura');
    return { versao: 1, execucao, baseArvore: antes.baseArvore, arvore: antes.arvore, fingerprint: antes.fingerprint, assinatura };
}

export async function conferirAvalCodex({ execucao, raiz, base, chave, aval }) {
    if (!aval || aval.versao !== 1 || aval.execucao !== execucao || !chave?.id || !chave?.publica) return false;
    const atual = await capturarDiffGate(raiz, base);
    if (aval.baseArvore !== atual.baseArvore || aval.arvore !== atual.arvore || aval.fingerprint !== atual.fingerprint || aval.assinatura?.fingerprint !== atual.fingerprint) return false;
    return assinaturaConfere(chave, aval.assinatura, contexto(execucao, raiz, atual.baseArvore), atual.fingerprint);
}
