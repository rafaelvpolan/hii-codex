// Assinatura do estado revisado. Não identifica quem controla a chave ou o terminal.
import { createHash } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinarAval, assinaturaConfere, lerChave } from './chave-humana.mjs';
import { evidenciaCodexVigente } from './evidencia-codex.mjs';
import { gateDaExecucaoVigente } from './gate-execucao.mjs';

const hash = valor => createHash('sha256').update(JSON.stringify(valor)).digest('hex');
function dadosDoAval(raiz, id, estado) {
    const gate = estado.revisoesCodex?.at(-1), evidencia = estado.evidenciasCodex;
    if (!gate || !evidencia || !['EXECUTING','REVIEWED'].includes(estado.status) || gate.preliminar !== (estado.status === 'EXECUTING') || gate.evidenciaHash !== evidencia.hash ||
        gate.fingerprint !== evidencia.fingerprint || !estado.chaveDoAval?.id || !estado.chaveDoAval?.publica)
        throw new Error('gate, evidência ou chave não vinculados');
    const gateHash = hash(gate);
    const compromisso = hash(['hii-codex/aval-execucao/v1', realpathSync(raiz), id, estado.planoHash,
        evidencia.hash, gateHash, gate.fingerprint, estado.chaveDoAval.id]);
    return { gateHash, evidenciaHash:evidencia.hash, fingerprint:gate.fingerprint, compromisso };
}

export async function assinarAvalDaExecucao({ raiz, id }, opcoes = {}) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'aval');
    try {
        const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
        if (!await evidenciaCodexVigente({raiz,id}) || !await gateDaExecucaoVigente({raiz,id}))
            throw new Error('aval exige evidência e gate preliminar ou final aprovados e vigentes');
        const dados = dadosDoAval(raiz,id,estado), chave = lerChave(opcoes.env ?? process.env);
        if (!chave || chave.id !== estado.chaveDoAval.id || chave.publica !== estado.chaveDoAval.publica)
            throw new Error('chave não corresponde à fixada na abertura');
        const assinatura = await assinarAval({ chave, execucao:dados.compromisso, fingerprint:dados.fingerprint }, opcoes);
        if (!assinaturaConfere(estado.chaveDoAval, assinatura, dados.compromisso, dados.fingerprint)) throw new Error('assinatura inválida');
        if (JSON.stringify(lerExecucao(raiz,id).estado) !== antes || !await evidenciaCodexVigente({raiz,id}) ||
            !await gateDaExecucaoVigente({raiz,id}) || JSON.stringify(lerExecucao(raiz,id).estado) !== antes)
            throw new Error('estado, evidência ou gate mudou durante o aval');
        const registro = { versao:1, tipo:'assinatura-chave', instante:new Date().toISOString(), ...dados,
            assinatura, autoriaHumanaVerificada:false, certificada:false };
        estado.avalCodex = registro; salvarExecucao(dir, estado);
        if (JSON.stringify(lerExecucao(raiz,id).estado.avalCodex) !== JSON.stringify(registro)) throw new Error('aval não foi persistido');
        return registro;
    } finally { soltarTravaDoLaco(dir); }
}

export async function avalDaExecucaoVigente({ raiz, id }) {
    try {
        const { estado } = lerExecucao(raiz,id), antes = JSON.stringify(estado), aval = estado.avalCodex;
        if (!aval || aval.versao !== 1 || aval.tipo !== 'assinatura-chave' || aval.autoriaHumanaVerificada !== false || aval.certificada !== false ||
            !await evidenciaCodexVigente({raiz,id}) || !await gateDaExecucaoVigente({raiz,id})) return false;
        const dados = dadosDoAval(raiz,id,estado);
        return Object.entries(dados).every(([k,v]) => aval[k] === v) &&
            assinaturaConfere(estado.chaveDoAval, aval.assinatura, dados.compromisso, dados.fingerprint) &&
            JSON.stringify(lerExecucao(raiz,id).estado) === antes;
    } catch { return false; }
}
