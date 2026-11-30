// Integração do gate com estado existente. Ainda não realiza transição de fase,
// aval humano ou certificação; todos os consumidores devem revalidar a árvore.
import { closeSync, existsSync, fsyncSync, linkSync, lstatSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco, ARQUIVO_DA_TRAVA, pidVivo } from './estado.mjs';
import { capturarDiffGate, executarGateCodex, impressaoDosCriterios, planoDeLentesCodex, prepararGateCodex, conferirGateCodex, validarVereditoDoGate, contextoDosContratosGate } from './gate-codex.mjs';
import { decidirPeloVeredito, idsDeCorrecao, idsDeCriterio, lerCriterios } from './zambot.mjs';
import { runGit } from './git.mjs';
import { evidenciaCodexVigente } from './evidencia-codex.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { fechoExecucaoVigente } from './fecho-execucao-codex.mjs';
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
        if (estado.gateTentativaAtual?.estado === 'executando') throw new Error('gate interrompido exige recuperação');
        const preliminar = estado.status === 'EXECUTING';
        if (!['EXECUTED','REVIEWED'].includes(estado.status) && !preliminar) throw new Error('gate exige execução concluída ou evidência preliminar vigente');
        const planoDaExecucao = conferirPlano(dir, estado).plano;
        if (!await headDaAberturaVigente(raiz, estado)) throw new Error('HEAD mudou desde a abertura sobre o índice');
        if (!assinaturaDoPlanoVigente({ raiz, id }) || !await evidenciaCodexVigente({ raiz, id })) throw new Error('gate exige evidência aprovada e vigente e plano assinado');
        if (!preliminar && !await fechoExecucaoVigente({raiz,id})) throw new Error('gate final exige fecho de fases e execução vigente');
        const base = baseDaExecucao(estado), alertas = alertasDoVermelho(estado.vermelho);
        const rotulo = `gate-${randomUUID()}`, diario = `${rotulo}.jsonl`;
        diarioFd = openSync(join(dir, diario), 'wx', 0o600);
        const antesDaCaptura = JSON.stringify(estado);
        const arvoreInicial = await capturarDiffGate(raiz, base);
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antesDaCaptura) throw new Error('estado mudou antes da intenção do gate');
        if (!preliminar) estado.status='EXECUTED';
        delete estado.avalCodex;
        estado.gateTentativaAtual = { diario, estado: 'executando', instante: new Date().toISOString(), processoMotor:process.pid, planoHash:estado.planoHash, base, arvore:arvoreInicial.arvore };
        salvarExecucao(dir, estado);
        const antes = JSON.stringify(estado);
        inicioPersistido = antes;
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes) throw new Error('intenção do gate não foi persistida');
        const aoDespacho = evento => { writeSync(diarioFd, `${JSON.stringify(evento)}\n`); fsyncSync(diarioFd); };
        const r = await executarGateCodex({ raiz, base, objetivo: estado.objetivo, spec, dirLog, rotulo, limite, maxLotes, alertas, multiplasLentes: true, aoDespacho, planoDaExecucao, referenciasFixadas:estado.aprovacaoDoPlano?.referenciasFixadas ?? [] });
        const atualizado = lerExecucao(raiz, id).estado;
        if (JSON.stringify(atualizado) !== antes) throw new Error('estado mudou durante o gate');
        conferirPlano(dir, atualizado);
        if (!await headDaAberturaVigente(raiz, atualizado)) throw new Error('HEAD mudou durante o gate sobre o índice');
        if (!await evidenciaCodexVigente({ raiz, id }) || !preliminar && !await fechoExecucaoVigente({raiz,id})) throw new Error('evidência ou fecho mudou durante o gate');
        const atual = await capturarDiffGate(raiz, base);
        if (atual.arvore !== r.arvore || atual.baseArvore !== r.baseArvore) throw new Error('árvore mudou antes de registrar o gate');
        const decisao = decidirPeloVeredito({ zambot: { voltas: 0, ultimaAssinatura: '' } }, r.veredito,
            { aceitaAberto: false, correcao: idsDeCorrecao(r.veredito, r.classesCorrecao) });
        const registro = { versao: 4, contratosHash:r.contratosHash, preliminar, evidenciaHash:estado.evidenciasCodex.hash, instante: new Date().toISOString(), planoRevisao: estado.planoRevisao, planoHash: estado.planoHash,
            base, alertas, criteriosHash: r.criteriosHash, objetivoHash: hashDoObjetivo(estado.objetivo), baseArvore: r.baseArvore, arvore: r.arvore, fingerprint: r.fingerprint, veredito: r.veredito, decisao,
            diario, rotulo, limite, maxLotes, cobertura: r.cobertura, lentes: r.lentes, politicaLentesHash: r.politicaLentesHash, lotes: r.lotes, despachos: r.despachos, despachoConjunto: r.despachoConjunto, custoDosDespachos: r.custoDosDespachos };
        atualizado.revisoesCodex = [...(atualizado.revisoesCodex ?? []), registro];
        atualizado.gateTentativaAtual.estado = 'concluida';
        const revisaoAprovada = r.veredito?.verdict === 'APPROVED' && decisao.acao === 'seguir' && !r.veredito.coberturaIncompleta &&
            Array.isArray(decisao.correcao) && !decisao.correcao.length && !r.cobertura.naoVistos.length && !r.cobertura.parciais.length;
        if (!preliminar && revisaoAprovada) atualizado.status='REVIEWED';
        salvarExecucao(dir, atualizado);
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== JSON.stringify(atualizado)) throw new Error('gate não foi persistido');
        if (!preliminar && revisaoAprovada && !await gateDaExecucaoVigente({raiz,id})) {
            const atual=lerExecucao(raiz,id).estado;
            if(JSON.stringify(atual)===JSON.stringify(atualizado)){atual.status='EXECUTED';salvarExecucao(dir,atual);}
            throw new Error('revisão final não permaneceu vigente');
        }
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

// Recupera somente revisões com processos identificáveis e já encerrados.
// Um filho que abandonou o grupo não pode ser detectado por esta verificação.
export async function recuperarGateInterrompido({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado), t = estado.gateTentativaAtual;
    if (t?.estado !== 'executando' || !Number.isSafeInteger(t.processoMotor) || t.processoMotor <= 0 ||
        !/^gate-[a-f0-9-]{36}\.jsonl$/.test(t.diario ?? '') || t.planoHash !== estado.planoHash || t.base !== baseDaExecucao(estado))
        throw new Error('intenção do gate não é recuperável automaticamente');
    conferirPlano(dir, estado);
    const atual = await capturarDiffGate(raiz, t.base);
    if (atual.arvore !== t.arvore || pidVivo(t.processoMotor)) throw new Error('árvore mudou ou processo do gate ainda está ativo');
    const arquivoDiario = join(dir, t.diario), infoDiario = lstatSync(arquivoDiario);
    if (!infoDiario.isFile() || infoDiario.isSymbolicLink() || infoDiario.size > 10_000_000) throw new Error('diário do gate inválido');
    const diario = readFileSync(arquivoDiario, 'utf8');
    if (!diario || !diario.endsWith('\n')) throw new Error('diário do gate incompleto; inspeção necessária');
    let aberto = null, processo = null; const processos = [];
    for (const linha of diario.trimEnd().split('\n')) {
        let e; try { e = JSON.parse(linha); } catch { throw new Error('diário do gate inválido'); }
        if (e.evento === 'inicio' && !aberto && typeof e.unidade === 'string' && e.unidade) { aberto=e.unidade; processo=null; continue; }
        if (e.evento === 'processo' && aberto && e.unidade === aberto && processo === null && Number.isSafeInteger(e.pid) && e.pid > 0) { processo=e.pid; processos.push(e.pid); continue; }
        if (e.evento === 'fim' && aberto && e.unidade === aberto && processo !== null) { aberto=null; processo=null; continue; }
        throw new Error('diário do gate sem sequência de processos verificável');
    }
    if (!processos.length || aberto && processo === null) throw new Error('processo do gate não identificável; inspeção necessária');
    for (const pid of processos) {
        if (pidVivo(pid)) throw new Error('processo do gate ainda está ativo');
        try { process.kill(-pid, 0); throw new Error('grupo do gate ainda está ativo'); } catch (e) { if (e.code !== 'ESRCH') throw e; }
    }
    const arquivo = join(dir, ARQUIVO_DA_TRAVA), info = lstatSync(arquivo, { throwIfNoEntry:false });
    if (info) {
        if (!info.isFile() || info.isSymbolicLink() || info.size > 4096) throw new Error('trava do gate inválida');
        const bruto = readFileSync(arquivo, 'utf8'); let trava;
        try { trava=JSON.parse(bruto); } catch { throw new Error('trava do gate inválida'); }
        if (trava.comando !== 'gate' || trava.pid !== t.processoMotor || !/^[a-f0-9-]{36}$/.test(trava.identidade ?? '')) throw new Error('trava não corresponde à intenção do gate');
        const agora = lstatSync(arquivo);
        if (agora.dev !== info.dev || agora.ino !== info.ino || agora.size !== info.size || agora.mtimeMs !== info.mtimeMs || readFileSync(arquivo,'utf8') !== bruto || JSON.stringify(lerExecucao(raiz,id).estado) !== antes || readFileSync(arquivoDiario,'utf8') !== diario) throw new Error('trava, diário ou estado mudou durante recuperação');
        const antigo = join(dir, `laco.trava.abandonada-${randomUUID()}`);
        renameSync(arquivo, antigo);
        const movida = lstatSync(antigo);
        if (movida.dev !== info.dev || movida.ino !== info.ino || readFileSync(antigo,'utf8') !== bruto) {
            try { linkSync(antigo, arquivo); } catch {}
            throw new Error('trava mudou ao ser arquivada; inspeção necessária');
        }
    }
    tomarTravaDoLaco(dir, 'recuperar-gate');
    try {
        if (JSON.stringify(lerExecucao(raiz,id).estado) !== antes || readFileSync(arquivoDiario,'utf8') !== diario || (await capturarDiffGate(raiz,t.base)).arvore !== t.arvore) throw new Error('estado, diário ou árvore mudou durante recuperação');
        if (pidVivo(t.processoMotor)) throw new Error('processo do gate ficou ativo durante recuperação');
        for (const pid of processos) {
            if (pidVivo(pid)) throw new Error('processo do gate ficou ativo durante recuperação');
            try { process.kill(-pid, 0); throw new Error('grupo do gate ficou ativo durante recuperação'); } catch (e) { if (e.code !== 'ESRCH') throw e; }
        }
        t.estado='interrompida'; t.encerradaEm=new Date().toISOString();
        salvarExecucao(dir, estado);
        if (lerExecucao(raiz,id).estado.gateTentativaAtual?.estado !== 'interrompida') throw new Error('interrupção não foi persistida');
        return { estado:'interrompida', diario:t.diario, aviso:'Uso pode ser desconhecido; processos que abandonaram o grupo não são detectáveis.' };
    } finally { soltarTravaDoLaco(dir); }
}

export async function gateDaExecucaoVigente({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id);
    const preliminar = estado.status === 'EXECUTING';
    if (!['EXECUTED', 'REVIEWED', 'EXECUTING'].includes(estado.status) || !await headDaAberturaVigente(raiz, estado)) return false;
    if (!assinaturaDoPlanoVigente({ raiz, id }) || !await evidenciaCodexVigente({ raiz, id }) || !preliminar && !await fechoExecucaoVigente({raiz,id})) return false;
    const planoDaExecucao = conferirPlano(dir, estado).plano;
    const registro = Array.isArray(estado.revisoesCodex) ? estado.revisoesCodex.at(-1) : null;
    const alertas = alertasDoVermelho(estado.vermelho);
    if (!registro || estado.gateTentativaAtual?.estado !== 'concluida' || estado.gateTentativaAtual.diario !== registro.diario || JSON.stringify(registro.alertas ?? []) !== JSON.stringify(alertas) || registro.versao !== 4 || registro.evidenciaHash !== estado.evidenciasCodex?.hash || (preliminar && registro.preliminar !== true) ||
        (!preliminar && registro.preliminar === true) || registro.planoRevisao !== estado.planoRevisao || registro.planoHash !== estado.planoHash ||
        registro.base !== baseDaExecucao(estado) || registro.criteriosHash !== impressaoDosCriterios(lerCriterios()) || registro.objetivoHash !== hashDoObjetivo(estado.objetivo) || registro.veredito?.verdict !== 'APPROVED' || registro.decisao?.acao !== 'seguir' ||
        !Array.isArray(registro.decisao?.correcao) || registro.decisao.correcao.length || registro.veredito?.coberturaIncompleta === true ||
        !Array.isArray(registro.cobertura?.naoVistos) || registro.cobertura.naoVistos.length ||
        !Array.isArray(registro.cobertura?.parciais) || registro.cobertura.parciais.length) return false;
    const atual = await capturarDiffGate(raiz, registro.base);
    let contratos;
    try { contratos = await contextoDosContratosGate(raiz, planoDaExecucao, atual.arvore, estado.aprovacaoDoPlano?.referenciasFixadas ?? []); } catch { return false; }
    if (registro.contratosHash !== contratos.hash) return false;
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
