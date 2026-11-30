// Coleta isolada de critérios: não encerra fases nem certifica a execução.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { arquivoDeEvidencias, coletarEvidencias, escreverAtomico, fingerprintDoTrabalho, relatorioConsistente } from './evidencias.mjs';
import { ancorarOnda, abrirIsolamento, limparIsolamento } from './isolamento.mjs';
import { runGit } from './git.mjs';
import { coberturaDosRequisitos } from './requisitos.mjs';
import { linhasSemTeste, temTabelas } from './risco.mjs';
import { lerElenco } from './despacho.mjs';
import { comandosDaProva, ehAuxiliarDeTeste, ehCriterioDeTeste, provadorDaCadeia, regexDeTeste } from './vermelho.mjs';

async function contexto(raiz, id) {
    const { dir, estado } = lerExecucao(raiz, id);
    if (estado.status !== 'EXECUTING' || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('evidência exige plano assinado e execução em andamento');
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
        const criterios = plano.criterios.filter(c => ehCriterioDeTeste(c) && evidencias.some(e => e.criterio === c.id && e.estado === 'aprovado') &&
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

export async function coletarEvidenciaCodex({ raiz, id }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'evidencias');
    let isolamento;
    try {
        const ctx = await contexto(raiz, id), antes = JSON.stringify(ctx.estado);
        const ancora = await ancorarOnda(raiz);
        const arvore = await runGit(raiz, ['rev-parse', '--verify', `${ancora}^{tree}`]);
        if (arvore.err || createHash('sha256').update(arvore.stdout.trim()).digest('hex') !== ctx.fingerprint) throw new Error('árvore mudou antes do isolamento');
        isolamento = await abrirIsolamento(raiz, id, ['evidencias'], ancora);
        const posto = isolamento.postos[0].dir;
        if (await fingerprintDoTrabalho(posto) !== ctx.fingerprint) throw new Error('worktree de evidência difere do checkpoint');
        const pasta = join(dir, 'evidencias-codex');
        const relatorio = await coletarEvidencias(ctx.plano, ctx.estado.planoRevisao, posto, pasta);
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
        const registro = { versao: 3, instante: relatorio.instante, planoHash: ctx.estado.planoHash, planoRevisao: ctx.estado.planoRevisao,
            fingerprint: ctx.fingerprint, arquivo, hash: createHash('sha256').update(readFileSync(arquivo)).digest('hex'), aprovado: relatorio.aprovado && requisitosAptos && tabelasAptas };
        ctx.estado.evidenciasCodex = registro; salvarExecucao(dir, ctx.estado);
        if (JSON.stringify(lerExecucao(raiz, id).estado.evidenciasCodex) !== JSON.stringify(registro)) throw new Error('evidência não foi persistida');
        return { ...registro, criteriosAprovados: relatorio.aprovado, evidencias: relatorio.evidencias, requisitos: relatorio.requisitos, tabelas: relatorio.tabelas, requisitosVerificados: relatorio.requisitos.conferido, certificada: false };
    } finally {
        try { if (isolamento) await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
        finally { soltarTravaDoLaco(dir); }
    }
}

export async function evidenciaCodexVigente({ raiz, id }) {
    try {
        const ctx = await contexto(raiz, id), r = ctx.estado.evidenciasCodex;
        const arquivo = arquivoDeEvidencias(join(ctx.dir, 'evidencias-codex'), id, ctx.estado.planoRevisao);
        if (!r || r.versao !== 3 || r.aprovado !== true || r.arquivo !== arquivo || r.planoHash !== ctx.estado.planoHash ||
            r.planoRevisao !== ctx.estado.planoRevisao || r.fingerprint !== ctx.fingerprint) return false;
        const documento = readFileSync(arquivo);
        if (createHash('sha256').update(documento).digest('hex') !== r.hash) return false;
        const relatorio = JSON.parse(documento);
        if (!relatorio.requisitos || !Array.isArray(relatorio.requisitos.semProva) || !Array.isArray(relatorio.requisitos.avisos) ||
            (Array.isArray(ctx.plano.requisitos) !== relatorio.requisitos.conferido) || relatorio.requisitos.semProva.length || relatorio.requisitos.avisos.length) return false;
        if (!relatorio.tabelas || relatorio.tabelas.conferido !== temTabelas(ctx.plano) || !Array.isArray(relatorio.tabelas.faltando) ||
            !Array.isArray(relatorio.tabelas.avisos) || relatorio.tabelas.faltando.length || relatorio.tabelas.avisos.length) return false;
        if (relatorio.aprovado !== true || relatorio.fingerprint !== ctx.fingerprint || !relatorioConsistente(relatorio, { plano: ctx.plano, revisao: ctx.estado.planoRevisao })) return false;
        const depois = await contexto(raiz, id);
        return JSON.stringify(depois.estado) === JSON.stringify(ctx.estado) && depois.fingerprint === ctx.fingerprint && assinaturaDoPlanoVigente({ raiz, id });
    } catch { return false; }
}
