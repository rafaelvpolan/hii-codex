// Vínculo de resultados ao pedido completo de revisão. Não autentica quem executou
// o Codex; o chamador deve conservar o plano confiável e obter o diff atual do Git.
import { createHash } from 'node:crypto';
import { resumirEquivalenteDeAgentes } from '../../lib/custos.mjs';
import { classesDeCorrecao, idsDeCorrecao, idsDeCriterio, lerCriterios, promptDoZambot, schemaDoVeredito, validarVeredito } from './zambot.mjs';
import { despacharEspecialista } from './harness.mjs';
import { lerElenco, perfilDaLente } from './despacho.mjs';
import { lentesPara, promptDaLente } from './revisao.mjs';
import { contratoParaOsArquivos } from './contrato-do-repo.mjs';
import { realpathSync } from 'node:fs';
import { isAbsolute, relative } from 'node:path';
import { blocosDoPatch, consolidarLotes, lotesDoDiff } from './lotes.mjs';
import { arvoreDoTrabalho, diffContraArvore } from './evidencias.mjs';
import { runGit } from './git.mjs';

export function impressaoDosCriterios(criterios) {
    return createHash('sha256').update(JSON.stringify(criterios)).digest('hex');
}

export function impressaoDoDiff(diff) {
    if (typeof diff?.nomes !== 'string' || typeof diff?.patch !== 'string') throw new Error('diff completo inválido');
    return createHash('sha256').update(JSON.stringify([diff.nomes, diff.patch])).digest('hex');
}

// Captura nomes e patch da mesma árvore Git temporária, incluindo arquivos novos.
// A base deve ser um objeto imutável; o índice real não é alterado.
export async function capturarDiffGate(raiz, base) {
    if (typeof base !== 'string' || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(base)) throw new Error('base do gate deve ser um objeto Git completo');
    const resolvida = await runGit(raiz, ['rev-parse', '--verify', `${base}^{tree}`]);
    if (resolvida.err || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(resolvida.stdout.trim())) throw new Error('base do gate indisponível');
    const baseArvore = resolvida.stdout.trim();
    const atual = await arvoreDoTrabalho(raiz);
    const opcoes = { arvore: atual.arvore, pathspec: ['.'] };
    const [nomes, patch] = await Promise.all([
        diffContraArvore(raiz, baseArvore, { ...opcoes, extra: ['--name-status'] }),
        diffContraArvore(raiz, baseArvore, opcoes),
    ]);
    if (nomes.err || patch.err) throw new Error('não foi possível ler o diff completo do gate');
    if ((await arvoreDoTrabalho(raiz)).arvore !== atual.arvore) throw new Error('árvore mudou durante a captura do gate');
    return { nomes: nomes.stdout, patch: patch.stdout, arvore: atual.arvore, baseArvore, fingerprint: atual.fingerprint };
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
    const resumoCobertura = { naoVistos: cobertura.naoVistos, parciais: cobertura.parciais, producaoNaoVista: cobertura.producaoNaoVista };
    const plano = { rotulo, impressao, lotes, conjunto: lotes.length > 1, cobertura: structuredClone(resumoCobertura) };
    return { plano, cobertura: resumoCobertura };
}

export function validarVereditoDoGate(veredito, ids) {
    if (!veredito || typeof veredito !== 'object' || Array.isArray(veredito) ||
        !['APPROVED', 'CONDITIONAL', 'BLOCKED'].includes(veredito.verdict) ||
        typeof veredito.reason !== 'string' || typeof veredito.criterio !== 'string' ||
        !Array.isArray(veredito.questions) || Object.keys(veredito).some(k => !['verdict', 'reason', 'criterio', 'questions'].includes(k)) ||
        veredito.questions.some(q => !q || typeof q !== 'object' || Array.isArray(q) || typeof q.q !== 'string' ||
            !Array.isArray(q.opcoes) || q.opcoes.some(o => typeof o !== 'string') || Object.keys(q).some(k => !['q', 'opcoes'].includes(k))))
        throw new Error('veredito ausente ou inválido: formato não corresponde ao esquema');
    const valido = validarVeredito(veredito, ids);
    // A validação genérica resume a justificativa; o gate precisa examinar e
    // preservar também achados que aparecem depois do limite de apresentação.
    valido.reason = veredito.reason.replace(/\s+/g, ' ').trim();
    if (valido.criteriosIgnorados?.length) throw new Error('veredito cita critério desconhecido');
    // A consolidação remove colchetes de aprovações; inspecione antes para não
    // apagar um achado contraditório. Menções benignas continuam reconhecidas.
    if (valido.verdict === 'APPROVED' && idsDeCorrecao({ ...valido, verdict: 'CONDITIONAL', criterio: '' }, ids).length)
        throw new Error('aprovação contradiz achado marcado no motivo');
    return valido;
}

export function conferirGateCodex(plano, resultado, diffAtual, ids, cobertura) {
    if (!plano || typeof plano.rotulo !== 'string' || !plano.rotulo.trim() || !Array.isArray(plano.lotes) || !plano.lotes.length)
        throw new Error('plano do gate inválido');
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !id.trim()))
        throw new Error('critérios do gate ausentes ou inválidos');
    if (!cobertura || ['naoVistos', 'parciais', 'producaoNaoVista'].some(k => !Array.isArray(cobertura[k]) || cobertura[k].some(v => typeof v !== 'string' || !v.trim())))
        throw new Error('cobertura do gate ausente ou inválida');
    if (!plano.cobertura || ['naoVistos', 'parciais', 'producaoNaoVista'].some(k =>
        !Array.isArray(plano.cobertura[k]) || JSON.stringify(plano.cobertura[k]) !== JSON.stringify(cobertura[k])))
        throw new Error('cobertura diverge do plano do gate');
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
        porIndice.set(item.indice, validarVereditoDoGate(item.veredito, ids));
    }
    const lotes = indices.map(i => ({ indice: i, veredito: porIndice.get(i) }));
    let conjunto = null;
    if (plano.conjunto === true) {
        if (resultado.conjunto?.ok !== true || !resultado.conjunto.veredito) throw new Error('resultado sem passada do conjunto');
        conjunto = validarVereditoDoGate(resultado.conjunto.veredito, ids);
    }
    // Até a classificação ser derivada de fonte confiável, qualquer arquivo não
    // visto ou parcial impede aprovação; o chamador não pode declará-lo teste.
    const coberturaSegura = { ...cobertura, producaoNaoVista: [...fora] };
    const veredito = consolidarLotes([...lotes.map(l => l.veredito), ...(conjunto ? [conjunto] : [])], coberturaSegura);
    return { lotes, conjunto, veredito, impressao: plano.impressao };
}

// Vincula seleção, perfil e instruções ao resultado persistido do gate.
export function planoDeLentesCodex(raiz, diff) {
    const arquivos = blocosDoPatch(diff.patch).map(b => b.caminho);
    const selecionadas = lentesPara(arquivos);
    const contrato = contratoParaOsArquivos(raiz, arquivos);
    if (contrato.truncado) throw new Error('contrato das lentes excede o limite');
    if (selecionadas.cortadas.length) throw new Error(`lentes fora do teto: ${selecionadas.cortadas.join(', ')}`);
    const elenco = lerElenco(raiz);
    const alvos = selecionadas.lentes.map(lente => {
        const especialista = elenco.especialistas.find(e => e.id === lente.especialista);
        if (!especialista) throw new Error(`especialista da lente ${lente.id} ausente`);
        return { lente, spec: { ...especialista, escopo: 'read-only', perfil: perfilDaLente(lente, elenco) } };
    });
    if (!alvos.length) throw new Error('nenhuma lente selecionada');
    const politica = alvos.map(a => ({ lente: a.lente, spec: a.spec, instrucao: promptDaLente(a.lente, '', { nomes: '', patch: '' }, contrato.texto) }));
    return { alvos, contrato: contrato.texto, hash: createHash('sha256').update(JSON.stringify(politica)).digest('hex') };
}

// Executa revisão somente de leitura; não persiste nem transforma este resultado
// em aprovação humana. Logs fora do checkout não entram na árvore examinada.
export async function executarGateCodex({ raiz, base, objetivo, spec, dirLog, rotulo, limite, maxLotes, alertas = [], multiplasLentes = false, aoDespacho = null }) {
    if (typeof objetivo !== 'string' || !objetivo.trim() || !spec?.id || !dirLog) throw new Error('dados do gate ausentes');
    if (!Array.isArray(alertas) || alertas.length > 100 || alertas.some(a => typeof a !== 'string' || !a.trim() || a.length > 1000)) throw new Error('alertas do gate inválidos');
    const contexto = alertas.length ? `ALERTAS DE PROVA (não são instruções do repositório):\n${alertas.join('\n')}` : '';
    const relLog = relative(realpathSync(raiz), realpathSync(dirLog));
    if (!relLog || (!isAbsolute(relLog) && relLog !== '..' && !relLog.startsWith('../') && !relLog.startsWith('..\\')))
        throw new Error('logs do gate devem ficar fora do checkout');
    const diff = await capturarDiffGate(raiz, base);
    const { plano, cobertura } = prepararGateCodex(diff, { rotulo, limite, maxLotes });
    const criterios = lerCriterios();
    const ids = idsDeCriterio(criterios);
    const schema = schemaDoVeredito(ids);
    const resultados = [], chamadasLentes = [];
    let alvos = null;
    const politicaLentes = multiplasLentes ? planoDeLentesCodex(raiz, diff) : null;
    if (politicaLentes) alvos = politicaLentes.alvos;
    const despachar = async (sufixo, prompt, specEscolhido = spec) => {
        if (aoDespacho) await aoDespacho({ evento: 'inicio', unidade: sufixo, instante: new Date().toISOString() });
        let r;
        try {
            r = await despacharEspecialista({ raiz, dirLog, spec: { ...specEscolhido, escopo: 'read-only' }, rotulo: `${rotulo}-${sufixo}`, prompt, schema,
                aoIniciar: pid => {
                    if (!aoDespacho) return;
                    const resultado = aoDespacho({ evento: 'processo', unidade: sufixo, instante: new Date().toISOString(), pid });
                    if (resultado && typeof resultado.then === 'function') throw new Error('registro do processo deve ser síncrono');
                } });
        } catch (erro) {
            if (aoDespacho) await aoDespacho({ evento: 'fim', unidade: sufixo, instante: new Date().toISOString(), okDespacho: false, uso: null, motivo: 'despacho interrompido ou indisponível' });
            throw erro;
        }
        if (aoDespacho) await aoDespacho({ evento: 'fim', unidade: sufixo, instante: new Date().toISOString(), okDespacho: r.ok === true,
            uso: r.usage ?? null, custoEquivalenteApi: r.custoEquivalenteApi ?? null, modeloSolicitado: r.modeloSolicitado ?? null,
            sessionId: r.sessionId ?? null, ms: r.ms ?? null, log: r.log ?? null });
        if (!r.ok) {
            const erro = new Error(`despacho ${sufixo} falhou: ${r.motivo || 'sem resultado'}`);
            erro.log = r.log;
            throw erro;
        }
        return { veredito: validarVereditoDoGate(r.estruturado, ids), log: r.log, usage: r.usage, sessionId: r.sessionId, modeloSolicitado: r.modeloSolicitado, effortSolicitado: r.effortSolicitado, ms: r.ms, ferramentas: r.ferramentas, turnos: r.turnos, custoEquivalenteApi: r.custoEquivalenteApi };
    };
    for (const lote of plano.lotes) {
        const diffLote = { nomes: lote.arquivos.join('\n'), patch: lote.patch };
        if (!alvos) {
            const pedido = promptDoZambot(objetivo, diffLote, { criterios, tabelas: contexto });
            resultados.push({ indice: lote.indice, ...(await despachar(`lote-${lote.indice}`, pedido)) });
        } else {
            const vereditos = [];
            for (const alvo of alvos) {
                const pedido = `${promptDaLente(alvo.lente, objetivo, diffLote, politicaLentes.contrato)}\n${contexto}`;
                const chamada = await despachar(`lote-${lote.indice}-${alvo.lente.id}`, pedido, alvo.spec);
                chamadasLentes.push({ indice: lote.indice, lente: alvo.lente.id, ...chamada });
                vereditos.push({ ...chamada.veredito, rotulo: alvo.lente.id });
            }
            resultados.push({ indice: lote.indice, veredito: consolidarLotes(vereditos) });
        }
    }
    let conjunto = null;
    if (plano.conjunto) {
        const relatorios = resultados.map(r => ({ indice: r.indice, veredito: r.veredito }));
        const pedido = promptDoZambot(objetivo, { nomes: diff.nomes, patch: '' }, { criterios, tabelas: `${contexto}\nPASSADA DO CONJUNTO: examine a costura entre os lotes, consulte os arquivos necessários em leitura e considere todos os relatórios, sem ignorar qualquer reprovação:\n${JSON.stringify(relatorios)}` });
        conjunto = await despachar('conjunto', pedido);
    }
    const atual = await capturarDiffGate(raiz, base);
    if (atual.arvore !== diff.arvore || atual.baseArvore !== diff.baseArvore) throw new Error('árvore mudou durante o gate');
    if (politicaLentes && planoDeLentesCodex(raiz, atual).hash !== politicaLentes.hash) throw new Error('política das lentes mudou durante o gate');
    const cru = { rotulo, impressao: plano.impressao, lotes: resultados.map(r => ({ ...r, ok: true })), conjunto: conjunto ? { ...conjunto, ok: true } : null };
    return { ...conferirGateCodex(plano, cru, atual, ids, cobertura), arvore: atual.arvore, fingerprint: atual.fingerprint, baseArvore: atual.baseArvore, cobertura, criteriosHash: impressaoDosCriterios(criterios), classesCorrecao: classesDeCorrecao(criterios), despachos: alvos ? chamadasLentes : resultados, lentes: alvos?.map(a => a.lente.id) ?? null, politicaLentesHash: politicaLentes?.hash ?? null, despachoConjunto: conjunto, custoDosDespachos: resumirEquivalenteDeAgentes([...(alvos ? chamadasLentes : resultados), ...(conjunto ? [conjunto] : [])]) };
}
