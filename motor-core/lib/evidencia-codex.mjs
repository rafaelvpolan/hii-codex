// Coleta isolada de critérios: não encerra fases nem certifica a execução.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { diagnosticarFasesCodex, fasesQueExigemReauditoria } from './fases-codex.mjs';
import { arquivoDeEvidencias, coletarEvidencias, escreverAtomico, fingerprintDoTrabalho, relatorioConsistente } from './evidencias.mjs';
import { ancorarOnda, abrirIsolamento, limparIsolamento } from './isolamento.mjs';
import { runGit } from './git.mjs';
import { coberturaDosRequisitos } from './requisitos.mjs';
import { conferirGarantiasPreservadas } from './garantias-codex.mjs';
import { avaliarMudancasConfiguracao, toolsDoDiff } from './tools-obrigatorias-codex.mjs';
import { temTestesIgnorados } from './resultado-de-teste.mjs';
import { conferirValoresDosContratos, leitorDaArvore } from './contratos.mjs';
import { garantiasDaBase, linhasSemTeste, temTabelas } from './risco.mjs';
import { lerElenco } from './despacho.mjs';
import { blobsNaArvore, comandosDaProva, comoMudou, ehAuxiliarDeTeste, ehCriterioDeTeste, provadorDaCadeia, provadoresAncestrais, regexDeTeste, rodarComando } from './vermelho.mjs';

async function contexto(raiz, id) {
    const { dir, estado } = lerExecucao(raiz, id);
    if (!['EXECUTING','EXECUTED','REVIEWED'].includes(estado.status) || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('evidência exige plano assinado e execução válida');
    const { plano, hash } = lerPlano(dir, estado.planoRevisao);
    if (hash !== estado.planoHash) throw new Error('plano alterado');
    const feitas = estado.checkpoint?.feitas, tentativas = estado.checkpoint?.tentativas;
    if (!Array.isArray(feitas) || !Array.isArray(tentativas) || new Set(feitas).size !== feitas.length ||
        feitas.length !== plano.microtasks.length || plano.microtasks.some(m => !feitas.includes(m.id) || m.dependeDe.some(d => !feitas.includes(d))) ||
        tentativas.some(t => ['executando', 'proposta', 'integrando', 'aplicada'].includes(t?.estado))) throw new Error('microtasks pendentes ou checkpoint inválido');
    const ramo = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    if (ramo.err || ramo.stdout.trim() !== estado.ramo) throw new Error('ramo mudou desde a abertura');
    if (estado.baseOrigem === 'indice') {
        const head = await runGit(raiz, ['rev-parse', '--verify', 'HEAD^{commit}']);
        if (head.err || head.stdout.trim() !== estado.headNaAbertura) throw new Error('HEAD mudou desde a abertura sobre o índice');
    }
    const fingerprint = await fingerprintDoTrabalho(raiz);
    if (fingerprint !== estado.checkpoint.fingerprint) throw new Error('árvore mudou desde o checkpoint');
    const diagnostico = await diagnosticarFasesCodex({ raiz, id });
    const defasadas = fasesQueExigemReauditoria(diagnostico.fases);
    if (defasadas.length) throw new Error(`revalidação de fase necessária ou indeterminada: ${defasadas.map(f => f.id).join(', ')}`);
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== JSON.stringify(estado) || diagnostico.fingerprint !== fingerprint)
        throw new Error('estado ou árvore mudou durante verificação das fases');
    return { dir, estado, plano, fingerprint };
}


// Vínculo conservador: um título só conta se um critério aprovado reconhecido
// alcança o arquivo sem filtro de nome; não prova a qualidade da asserção.
export async function conferirRequisitosETabelasCodex(raiz, plano, evidencias, arvore) {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(arvore ?? ''))) throw new Error('árvore imutável obrigatória para conferência');
    const precisaTitulos = (Array.isArray(plano.requisitos) && plano.requisitos.some(r => typeof r.teste === 'string')) || temTabelas(plano);
    let textoDosTestes = '', arquivos = [], avisos = [];
    const textosPorArquivo = new Map();
    if (precisaTitulos) {
        const elenco = lerElenco(raiz), rx = regexDeTeste(elenco, provadorDaCadeia(raiz));
        const lista = await runGit(raiz, ['ls-tree', '-r', '-z', '--full-tree', arvore]);
        if (lista.err) throw new Error('não foi possível enumerar testes da árvore');
        const criterios = plano.criterios.filter(c => ehCriterioDeTeste(c) && evidencias.some(e => e.criterio === c.id && e.estado === 'aprovado' && !temTestesIgnorados(e.saida)) &&
            !c.comando.argumentos.some(a => /^(?:--(?:test-name-pattern|test-skip-pattern|test-only|test-shard|testNamePattern|testPathPattern|grep|match|filter|project|projects|shard|exclude|ignore)(?:=|$)|-[kmtg](?:=|$))/.test(a)));
        const entradas = lista.stdout.split('\0').filter(Boolean);
        for (const entrada of entradas) {
            const m = entrada.match(/^(100644|100755) blob ([a-f0-9]{40}(?:[a-f0-9]{24})?)\t([\s\S]+)$/);
            if (!m) continue;
            const caminho = m[3]; rx.lastIndex = 0;
            if (!rx.test(caminho) || ehAuxiliarDeTeste(caminho)) continue;
            const coberto = criterios.some(c => {
                const r = comandosDaProva([c], [caminho], [c.id], raiz);
                return !r.semCriterio && !r.foraDeAlcance.length && r.comandos.some(cmd => cmd.restrito);
            });
            if (!coberto) continue;
            if (arquivos.length >= 250) { avisos.push('limite de 250 arquivos de teste atingido'); break; }
            const tamanho = await runGit(raiz, ['cat-file', '-s', m[2]]);
            const bytes = Number(tamanho.stdout.trim());
            if (tamanho.err || !Number.isSafeInteger(bytes) || bytes > 1024 * 1024 || bytes < 0 || textoDosTestes.length + bytes > 4 * 1024 * 1024) {
                avisos.push(`teste não examinado por limite ou erro: ${caminho}`); continue;
            }
            const blob = await runGit(raiz, ['cat-file', 'blob', m[2]]);
            if (blob.err || blob.bruto.length !== bytes) { avisos.push(`teste não pôde ser lido: ${caminho}`); continue; }
            textoDosTestes += `\n${blob.stdout}\n`; arquivos.push(caminho); textosPorArquivo.set(caminho, blob.stdout);
        }
    }
    const resultado = coberturaDosRequisitos(plano, { textoDosTestes, evidencias });
    const requisitos = { ...resultado, arquivos, avisos };
    const tabelas = { conferido: temTabelas(plano), faltando: linhasSemTeste(plano, textoDosTestes, caminho => textosPorArquivo.get(caminho) ?? ''), arquivos, avisos };
    return { requisitos, tabelas };
}
export async function conferirRequisitosCodex(raiz, plano, evidencias, arvore) {
    return (await conferirRequisitosETabelasCodex(raiz, plano, evidencias, arvore)).requisitos;
}


// Reexecuta no checkpoint final os comandos que provaram o vermelho.
export async function verificarVerdeFinal(raiz, plano, estado, arvore) {
    const vermelhos = estado.vermelho ?? [];
    if (!Array.isArray(vermelhos) || new Set(vermelhos.map(v => v?.microtask)).size !== vermelhos.length) throw new Error('registros do vermelho inválidos');
    const elenco = lerElenco(raiz), provador = provadorDaCadeia(raiz);
    const criterios = new Set(plano.criterios.filter(ehCriterioDeTeste).map(c => c.id));
    const necessarios = new Set(plano.microtasks.filter(m => elenco.especialistas.find(e => e.id === m.agente)?.papel === 'implementador' && m.escopo !== 'read-only')
        .flatMap(m => provadoresAncestrais(m, plano.microtasks, provador, criterios).map(t => t.id)));
    if ([...necessarios].some(id => !vermelhos.some(v => v.microtask === id))) throw new Error('prova vermelha necessária não foi registrada');
    if (!vermelhos.length) return { conferido: false, aprovado: false, resultados: [], formatados: [] };
    const resultados = [], formatados = [];
    for (const prova of vermelhos) {
        const m = plano.microtasks.find(t => t.id === prova.microtask && t.agente === provador);
        if (!m || !estado.checkpoint.feitas.includes(m.id) || prova.planoHash !== estado.planoHash || prova.planoRevisao !== estado.planoRevisao ||
            !Array.isArray(prova.arquivos) || !prova.arquivos.length || !Array.isArray(prova.comandos) || !prova.comandos.length ||
            prova.comandos.some(c => !Number.isSafeInteger(c.exitCode) || c.exitCode === 0)) throw new Error('registro da prova vermelha inválido');
        const blobs = await blobsNaArvore(raiz, arvore, prova.arquivos.map(a => a.caminho));
        for (const a of prova.arquivos) {
            if (!a.blob || !blobs[a.caminho]) return { conferido: true, aprovado: false, motivo: `teste do vermelho ausente: ${a.caminho}`, resultados, formatados };
            if (a.blob !== blobs[a.caminho]) {
                if (await comoMudou(raiz, a.caminho, a.blob, blobs[a.caminho]) !== 'formatacao')
                    return { conferido: true, aprovado: false, motivo: `teste do vermelho mudou: ${a.caminho}`, resultados, formatados };
                formatados.push({ microtask: m.id, arquivo: a.caminho, blobVermelho: a.blob, blobAtual: blobs[a.caminho] });
            }
        }
        const comandos = comandosDaProva(plano.criterios, prova.arquivos.map(a => a.caminho), m.criterios, raiz);
        const campos = c => ({ criterio: c.criterio, comando: c.comando ?? [c.binario, ...c.argumentos], diretorio: c.diretorio, timeoutMs: c.timeoutMs, restrito: c.restrito });
        if (comandos.semCriterio || comandos.foraDeAlcance.length || !comandos.comandos.length ||
            JSON.stringify(comandos.comandos.map(campos)) !== JSON.stringify(prova.comandos.map(campos))) throw new Error('comandos da prova vermelha divergiram');
        for (const c of comandos.comandos) {
            const resultado = await rodarComando(raiz, c);
            resultados.push({ microtask: m.id, criterio: c.criterio, comando: [c.binario, ...c.argumentos], ...resultado });
            if (resultado.estado !== 'verde') return { conferido: true, aprovado: false, motivo: `verde falhou ou é inconclusivo: ${c.criterio}`, resultados, formatados };
        }
    }
    return { conferido: true, aprovado: true, resultados, formatados };
}

export async function coletarEvidenciaCodex({ raiz, id }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'evidencias');
    let isolamento;
    try {
        const ctx = await contexto(raiz, id), antes = JSON.stringify(ctx.estado);
        if (ctx.estado.status !== 'EXECUTING') throw new Error('coleta exige execução em andamento');
        const ancora = await ancorarOnda(raiz);
        const arvore = await runGit(raiz, ['rev-parse', '--verify', `${ancora}^{tree}`]);
        if (arvore.err || createHash('sha256').update(arvore.stdout.trim()).digest('hex') !== ctx.fingerprint) throw new Error('árvore mudou antes do isolamento');
        isolamento = await abrirIsolamento(raiz, id, ['evidencias'], ancora);
        const posto = isolamento.postos[0].dir;
        if (await fingerprintDoTrabalho(posto) !== ctx.fingerprint) throw new Error('worktree de evidência difere do checkpoint');
        const pasta = join(dir, 'evidencias-codex');
        const relatorio = await coletarEvidencias(ctx.plano, ctx.estado.planoRevisao, posto, pasta);
        relatorio.tools = await toolsDoDiff(posto, ctx.estado.baseRef, arvore.stdout.trim(), ctx.plano.criterios);
        relatorio.configuracao = avaliarMudancasConfiguracao(relatorio.tools, ctx.plano);
        const contratosDeclarados = Array.isArray(ctx.plano.contratos) && ctx.plano.contratos.some(c => c.campos?.some(f => f.valores?.length));
        const rxTeste = regexDeTeste(lerElenco(posto), provadorDaCadeia(posto));
        relatorio.valoresDosContratos = { conferido: contratosDeclarados,
            divergencias: conferirValoresDosContratos(posto, ctx.plano, relatorio.tools.arquivos, rxTeste, leitorDaArvore(posto, arvore.stdout.trim())) };
        relatorio.garantias = await conferirGarantiasPreservadas(posto, ctx.plano, ctx.estado.baseRef, arvore.stdout.trim());
        relatorio.verde = await verificarVerdeFinal(posto, ctx.plano, ctx.estado, arvore.stdout.trim());
        const conferencia = await conferirRequisitosETabelasCodex(posto, ctx.plano, relatorio.evidencias, arvore.stdout.trim());
        relatorio.requisitos = conferencia.requisitos; relatorio.tabelas = conferencia.tabelas;
        const depois = await contexto(raiz, id);
        if (await fingerprintDoTrabalho(posto) !== ctx.fingerprint && relatorio.aprovado) throw new Error('árvore isolada mudou após execução dos critérios');
        if (JSON.stringify(depois.estado) !== antes || depois.fingerprint !== ctx.fingerprint || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado, árvore ou plano mudou durante evidências');
        if (relatorio.fingerprint !== ctx.fingerprint || !relatorioConsistente(relatorio, { plano: ctx.plano, revisao: ctx.estado.planoRevisao })) throw new Error('relatório de evidências inconsistente');
        const arquivo = arquivoDeEvidencias(pasta, id, ctx.estado.planoRevisao);
        escreverAtomico(arquivo, `${JSON.stringify(relatorio, null, 2)}\n`);
        const requisitosAptos = !relatorio.requisitos.conferido || (!relatorio.requisitos.semProva.length && !relatorio.requisitos.avisos.length);
        const tabelasAptas = !relatorio.tabelas.conferido || (!relatorio.tabelas.faltando.length && !relatorio.tabelas.avisos.length);
        const registro = { versao: 12, instante: relatorio.instante, planoHash: ctx.estado.planoHash, planoRevisao: ctx.estado.planoRevisao,
            fingerprint: ctx.fingerprint, arquivo, hash: createHash('sha256').update(readFileSync(arquivo)).digest('hex'), aprovado: relatorio.aprovado && !relatorio.tools.faltando.length && relatorio.configuracao.ok && !relatorio.valoresDosContratos.divergencias.length && relatorio.garantias.ok && requisitosAptos && tabelasAptas && (!relatorio.verde.conferido || relatorio.verde.aprovado) };
        ctx.estado.evidenciasCodex = registro; salvarExecucao(dir, ctx.estado);
        if (JSON.stringify(lerExecucao(raiz, id).estado.evidenciasCodex) !== JSON.stringify(registro)) throw new Error('evidência não foi persistida');
        return { ...registro, criteriosAprovados: relatorio.aprovado, evidencias: relatorio.evidencias, tools: relatorio.tools, configuracao: relatorio.configuracao, valoresDosContratos: relatorio.valoresDosContratos, garantias: relatorio.garantias, verde: relatorio.verde, requisitos: relatorio.requisitos, tabelas: relatorio.tabelas, requisitosVerificados: relatorio.requisitos.conferido, certificada: false };
    } finally {
        try { if (isolamento) await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
        finally { soltarTravaDoLaco(dir); }
    }
}

export async function evidenciaCodexVigente({ raiz, id }) {
    try {
        const ctx = await contexto(raiz, id), r = ctx.estado.evidenciasCodex;
        const arquivo = arquivoDeEvidencias(join(ctx.dir, 'evidencias-codex'), id, ctx.estado.planoRevisao);
        if (!r || r.versao !== 12 || r.aprovado !== true || r.arquivo !== arquivo || r.planoHash !== ctx.estado.planoHash ||
            r.planoRevisao !== ctx.estado.planoRevisao || r.fingerprint !== ctx.fingerprint) return false;
        const documento = readFileSync(arquivo);
        if (createHash('sha256').update(documento).digest('hex') !== r.hash) return false;
        const relatorio = JSON.parse(documento);
        if (!relatorio.tools || !Array.isArray(relatorio.tools.faltando) || relatorio.tools.faltando.length || !Array.isArray(relatorio.tools.configuracoesAlteradas)) return false;
        const configuracao = avaliarMudancasConfiguracao(relatorio.tools, ctx.plano);
        if (!configuracao.ok || JSON.stringify(configuracao) !== JSON.stringify(relatorio.configuracao)) return false;
        const toolsAtuais = await toolsDoDiff(raiz, ctx.estado.baseRef, ctx.estado.checkpoint.arvore, ctx.plano.criterios);
        if (JSON.stringify(toolsAtuais) !== JSON.stringify(relatorio.tools)) return false;
        const declarados = Array.isArray(ctx.plano.contratos) && ctx.plano.contratos.some(c => c.campos?.some(f => f.valores?.length));
        const divergencias = conferirValoresDosContratos(raiz, ctx.plano, toolsAtuais.arquivos,
            regexDeTeste(lerElenco(raiz), provadorDaCadeia(raiz)), leitorDaArvore(raiz, ctx.estado.checkpoint.arvore));
        if (!relatorio.valoresDosContratos || relatorio.valoresDosContratos.conferido !== declarados ||
            !Array.isArray(relatorio.valoresDosContratos.divergencias) || divergencias.length ||
            JSON.stringify(relatorio.valoresDosContratos.divergencias) !== JSON.stringify(divergencias)) return false;
        if (!relatorio.garantias || relatorio.garantias.conferido !== (garantiasDaBase(ctx.plano).length > 0) || relatorio.garantias.ok !== true || !Array.isArray(relatorio.garantias.alterados) || relatorio.garantias.alterados.length) return false;
        if (!relatorio.verde || relatorio.verde.conferido !== !!ctx.estado.vermelho?.length ||
            (relatorio.verde.conferido && (relatorio.verde.aprovado !== true || !Array.isArray(relatorio.verde.resultados) || !relatorio.verde.resultados.length || relatorio.verde.resultados.some(x => x.estado !== 'verde' || x.exitCode !== 0 || x.timeout !== false)))) return false;
        if (!relatorio.requisitos || !Array.isArray(relatorio.requisitos.semProva) || !Array.isArray(relatorio.requisitos.avisos) ||
            (Array.isArray(ctx.plano.requisitos) !== relatorio.requisitos.conferido) || relatorio.requisitos.semProva.length || relatorio.requisitos.avisos.length) return false;
        if (!relatorio.tabelas || relatorio.tabelas.conferido !== temTabelas(ctx.plano) || !Array.isArray(relatorio.tabelas.faltando) ||
            !Array.isArray(relatorio.tabelas.avisos) || relatorio.tabelas.faltando.length || relatorio.tabelas.avisos.length) return false;
        if (relatorio.aprovado !== true || relatorio.fingerprint !== ctx.fingerprint || !relatorioConsistente(relatorio, { plano: ctx.plano, revisao: ctx.estado.planoRevisao })) return false;
        const depois = await contexto(raiz, id);
        return JSON.stringify(depois.estado) === JSON.stringify(ctx.estado) && depois.fingerprint === ctx.fingerprint && assinaturaDoPlanoVigente({ raiz, id });
    } catch { return false; }
}
