// Integração do gate com estado existente. Ainda não realiza transição de fase,
// aval humano ou certificação; todos os consumidores devem revalidar a árvore.
import { closeSync, existsSync, fsyncSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco, ARQUIVO_DA_TRAVA } from './estado.mjs';
import { capturarDiffGate, executarGateCodex, impressaoDosCriterios, planoDeLentesCodex, prepararGateCodex, conferirGateCodex, validarVereditoDoGate } from './gate-codex.mjs';
import { decidirPeloVeredito, idsDeCorrecao, idsDeCriterio, lerCriterios } from './zambot.mjs';
import { runGit } from './git.mjs';
import { evidenciaCodexVigente } from './evidencia-codex.mjs';
import { alertasDoVermelho } from './alertas-vermelho.mjs';
import { consolidarLotes } from './lotes.mjs';

const hashDoObjetivo = objetivo => createHash('sha256').update(String(objetivo ?? '')).digest('hex');
function baseDaExecucao(estado) {
    const base = estado.baseRef ?? estado.base;
    if (typeof base !== 'string' || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(base)) throw new Error('execução não tem base Git imutável');
    return base;
}
async function headDaAberturaVigente(raiz, estado) {
    if (estado.baseOrigem !== 'indice') return true;
    if (typeof estado.headNaAbertura !== 'string' || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(estado.headNaAbertura)) return false;
    const head = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
    return !head.err && head.stdout.trim() === estado.headNaAbertura;
}
function conferirPlano(dir, estado) {
    if (!Number.isSafeInteger(estado.planoRevisao) || estado.planoRevisao < 1 || !estado.planoHash) throw new Error('execução sem plano verificável');
    const plano = lerPlano(dir, estado.planoRevisao);
    if (plano.hash !== estado.planoHash) throw new Error('plano da execução foi alterado');
    return plano;
}

export async function executarGateDaExecucao({ raiz, id, dirLog, spec, limite = 60000, maxLotes = 4 }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'gate');
    let diarioFd = null, inicioPersistido = null;
    try {
        const { estado } = lerExecucao(raiz, id);
        const preliminar = estado.status === 'EXECUTING';
        if (estado.status !== 'EXECUTED' && !preliminar) throw new Error('gate exige execução concluída ou evidência preliminar vigente');
        if (preliminar && !await evidenciaCodexVigente({ raiz, id })) throw new Error('gate preliminar exige evidência aprovada e vigente');
        conferirPlano(dir, estado);
        if (!await headDaAberturaVigente(raiz, estado)) throw new Error('HEAD mudou desde a abertura sobre o índice');
        const base = baseDaExecucao(estado), alertas = alertasDoVermelho(estado.vermelho);
        const rotulo = `gate-${randomUUID()}`, diario = `${rotulo}.jsonl`;
        diarioFd = openSync(join(dir, diario), 'wx', 0o600);
        estado.gateTentativaAtual = { diario, estado: 'executando', instante: new Date().toISOString() };
        salvarExecucao(dir, estado);
        const antes = JSON.stringify(estado);
        inicioPersistido = antes;
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes) throw new Error('intenção do gate não foi persistida');
        const aoDespacho = evento => { writeSync(diarioFd, `${JSON.stringify(evento)}\n`); fsyncSync(diarioFd); };
        const r = await executarGateCodex({ raiz, base, objetivo: estado.objetivo, spec, dirLog, rotulo, limite, maxLotes, alertas, multiplasLentes: true, aoDespacho });
        const atualizado = lerExecucao(raiz, id).estado;
        if (JSON.stringify(atualizado) !== antes) throw new Error('estado mudou durante o gate');
        conferirPlano(dir, atualizado);
        if (!await headDaAberturaVigente(raiz, atualizado)) throw new Error('HEAD mudou durante o gate sobre o índice');
        if (preliminar && !await evidenciaCodexVigente({ raiz, id })) throw new Error('evidência mudou durante o gate preliminar');
        const atual = await capturarDiffGate(raiz, base);
        if (atual.arvore !== r.arvore || atual.baseArvore !== r.baseArvore) throw new Error('árvore mudou antes de registrar o gate');
        const decisao = decidirPeloVeredito({ zambot: { voltas: 0, ultimaAssinatura: '' } }, r.veredito,
            { aceitaAberto: false, correcao: idsDeCorrecao(r.veredito, r.classesCorrecao) });
        const registro = { versao: 2, preliminar, ...(preliminar ? { evidenciaHash: estado.evidenciasCodex.hash } : {}), instante: new Date().toISOString(), planoRevisao: estado.planoRevisao, planoHash: estado.planoHash,
            base, alertas, criteriosHash: r.criteriosHash, objetivoHash: hashDoObjetivo(estado.objetivo), baseArvore: r.baseArvore, arvore: r.arvore, fingerprint: r.fingerprint, veredito: r.veredito, decisao,
            diario, rotulo, limite, maxLotes, cobertura: r.cobertura, lentes: r.lentes, politicaLentesHash: r.politicaLentesHash, lotes: r.lotes, despachos: r.despachos, despachoConjunto: r.despachoConjunto, custoDosDespachos: r.custoDosDespachos };
        atualizado.revisoesCodex = [...(atualizado.revisoesCodex ?? []), registro];
        atualizado.gateTentativaAtual.estado = 'concluida';
        salvarExecucao(dir, atualizado);
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== JSON.stringify(atualizado)) throw new Error('gate não foi persistido');
        return registro;
    } catch (erro) {
        if (inicioPersistido !== null) {
            try {
                const atual = lerExecucao(raiz, id).estado;
                if (JSON.stringify(atual) === inicioPersistido) {
                    atual.gateTentativaAtual.estado = 'falhou';
                    salvarExecucao(dir, atual);
                }
            } catch { /* Nunca sobrescreve um estado que não pode ser conferido. */ }
        }
        throw erro;
    } finally { try { if (diarioFd !== null) closeSync(diarioFd); } finally { soltarTravaDoLaco(dir); } }
}

export async function gateDaExecucaoVigente({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id);
    const preliminar = estado.status === 'EXECUTING';
    if (!['EXECUTED', 'REVIEWED', 'EXECUTING'].includes(estado.status) || !await headDaAberturaVigente(raiz, estado)) return false;
    if (preliminar && !await evidenciaCodexVigente({ raiz, id })) return false;
    conferirPlano(dir, estado);
    const registro = Array.isArray(estado.revisoesCodex) ? estado.revisoesCodex.at(-1) : null;
    const alertas = alertasDoVermelho(estado.vermelho);
    if (!registro || estado.gateTentativaAtual?.estado !== 'concluida' || estado.gateTentativaAtual.diario !== registro.diario || JSON.stringify(registro.alertas ?? []) !== JSON.stringify(alertas) || registro.versao !== 2 || (preliminar && (registro.preliminar !== true || registro.evidenciaHash !== estado.evidenciasCodex?.hash)) ||
        (!preliminar && registro.preliminar === true) || registro.planoRevisao !== estado.planoRevisao || registro.planoHash !== estado.planoHash ||
        registro.base !== baseDaExecucao(estado) || registro.criteriosHash !== impressaoDosCriterios(lerCriterios()) || registro.objetivoHash !== hashDoObjetivo(estado.objetivo) || registro.veredito?.verdict !== 'APPROVED' || registro.decisao?.acao !== 'seguir' ||
        !Array.isArray(registro.decisao?.correcao) || registro.decisao.correcao.length || registro.veredito?.coberturaIncompleta === true ||
        !Array.isArray(registro.cobertura?.naoVistos) || registro.cobertura.naoVistos.length ||
        !Array.isArray(registro.cobertura?.parciais) || registro.cobertura.parciais.length) return false;
    const atual = await capturarDiffGate(raiz, registro.base);
    const politica = planoDeLentesCodex(raiz, atual);
    const esperadas = politica.alvos.map(a => a.lente.id);
    if (registro.politicaLentesHash !== politica.hash || JSON.stringify(registro.lentes) !== JSON.stringify(esperadas) ||
        !Array.isArray(registro.lotes) || !registro.lotes.length || !Array.isArray(registro.despachos) ||
        registro.despachos.length !== registro.lotes.length * esperadas.length ||
        registro.lotes.some(l => esperadas.some(id => registro.despachos.filter(d => d.indice === l.indice && d.lente === id && d.veredito).length !== 1))) return false;
    if (atual.arvore !== registro.arvore || atual.baseArvore !== registro.baseArvore || atual.fingerprint !== registro.fingerprint ||
        typeof registro.rotulo !== 'string' || `${registro.rotulo}.jsonl` !== registro.diario) return false;
    try {
        const { plano, cobertura } = prepararGateCodex(atual, { rotulo: registro.rotulo, limite: registro.limite, maxLotes: registro.maxLotes });
        if (JSON.stringify(cobertura) !== JSON.stringify(registro.cobertura) ||
            JSON.stringify(plano.lotes.map(l => l.indice)) !== JSON.stringify(registro.lotes.map(l => l.indice))) return false;
        const ids = idsDeCriterio(lerCriterios());
        const lotes = plano.lotes.map(l => ({ indice: l.indice, ok:true, veredito: consolidarLotes(esperadas.map(id => {
            const d = registro.despachos.find(x => x.indice === l.indice && x.lente === id);
            return { ...validarVereditoDoGate(d.veredito, ids), rotulo:id };
        })) }));
        const conjunto = registro.despachoConjunto ? { ok:true, veredito:registro.despachoConjunto.veredito } : null;
        const refeito = conferirGateCodex(plano, { rotulo:plano.rotulo, impressao:plano.impressao, lotes, conjunto }, atual, ids, cobertura);
        return JSON.stringify(refeito.lotes) === JSON.stringify(registro.lotes) &&
            JSON.stringify(refeito.conjunto) === JSON.stringify(registro.despachoConjunto?.veredito ?? null) &&
            JSON.stringify(refeito.veredito) === JSON.stringify(registro.veredito);
    } catch { return false; }
}
