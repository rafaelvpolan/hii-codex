// Refaz o vermelho sobre a árvore anterior à implementação, com testes atuais.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { fingerprintDoTrabalho } from './evidencias.mjs';
import { abrirIsolamento, limparIsolamento } from './isolamento.mjs';
import { provadorDaCadeia, provadoresAncestrais, ehAuxiliarDeTeste, ehCriterioDeTeste, provarOVermelhoDosTestes, regexDeTeste } from './vermelho.mjs';
import { runGit } from './git.mjs';
import { lerElenco } from './despacho.mjs';
import { dentroDoWriteSet, normalizarCaminho } from './operacoes-de-arquivo.mjs';
import { verificarGarantiasDaBase } from './despacho-codex.mjs';

export async function refazerVermelhoCodex({ raiz, id, microtask }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'refazer-vermelho');
    let isolamento, temporario;
    try {
        const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
        if (estado.status !== 'EXECUTING' || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('plano ou execução inválida');
        const ativas = (estado.checkpoint?.tentativas ?? []).filter(t => ['executando','proposta','integrando','aplicada'].includes(t?.estado));
        if (ativas.length !== 1 || ativas[0].estado !== 'aplicada') throw new Error('refazer exige uma proposta aplicada e ainda não concluída');
        const t = ativas[0];
        if (t.revisao && (t.revisao.veredito?.verdict !== 'APPROVED' || t.revisao.decisao?.acao !== 'seguir')) throw new Error('revisão reprovada exige reparo antes de refazer');
        const plano = lerPlano(dir, estado.planoRevisao).plano, escritor = plano.microtasks.find(m => m.id === t.microtask);
        const provador = provadorDaCadeia(raiz), idsTeste = new Set(plano.criterios.filter(ehCriterioDeTeste).map(c => c.id));
        const alvo = escritor && provadoresAncestrais(escritor, plano.microtasks, provador, idsTeste).find(m => m.id === microtask);
        const provas = (estado.vermelho ?? []).filter(v => v.microtask === microtask && v.planoHash === estado.planoHash && v.planoRevisao === estado.planoRevisao);
        if (!alvo || provas.length !== 1 || !estado.checkpoint.feitas.includes(microtask)) throw new Error('prova vermelha ancestral não encontrada');
        const anterior = provas[0], base = anterior.refeito ? anterior.arvoreDaProva : anterior.arvore;
        if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(base ?? '')) || !Array.isArray(anterior.arquivos) || !anterior.arquivos.length ||
            new Set(anterior.arquivos.map(a => a?.caminho)).size !== anterior.arquivos.length || t.planoHash !== estado.planoHash) throw new Error('registro de prova inválido');
        const ramo = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
        const fingerprint = await fingerprintDoTrabalho(raiz);
        if (ramo.err || ramo.stdout.trim() !== estado.ramo || fingerprint !== createHash('sha256').update(t.arvoreProposta).digest('hex')) throw new Error('ramo ou árvore difere da proposta aplicada');
        temporario = mkdtempSync(join(tmpdir(), 'hii-refazer-indice-'));
        const indice = join(temporario, 'indice'), env = { GIT_INDEX_FILE: indice, GIT_AUTHOR_NAME:'motor', GIT_AUTHOR_EMAIL:'motor@local', GIT_COMMITTER_NAME:'motor', GIT_COMMITTER_EMAIL:'motor@local' };
        const indiceGit = (...args) => runGit(raiz, args, env);
        if ((await indiceGit('read-tree', base)).err) throw new Error('árvore anterior da prova indisponível');
        const caminhos = [], rx = regexDeTeste(lerElenco(raiz), provador);
        for (const a of anterior.arquivos) {
            if (typeof a.caminho !== 'string' || !a.caminho || a.caminho.includes('\0')) throw new Error('caminho de teste inválido');
            const caminho = normalizarCaminho(a.caminho);
            if (caminho.motivo || caminho.caminho !== a.caminho) throw new Error('caminho de teste inseguro');
            rx.lastIndex = 0;
            if (!rx.test(a.caminho) || ehAuxiliarDeTeste(a.caminho) || !dentroDoWriteSet(a.caminho, alvo.arquivos)) throw new Error('arquivo fora do escopo original de testes');
            const item = await runGit(raiz, ['ls-tree', '-z', t.arvoreProposta, '--', `:(literal)${a.caminho}`]);
            const entradas = item.stdout.split('\0').filter(Boolean), m = entradas[0]?.match(/^(100644|100755) blob ([a-f0-9]{40}(?:[a-f0-9]{24})?)\t([\s\S]+)$/);
            if (item.err || entradas.length !== 1 || !m || m[3] !== a.caminho) throw new Error('teste atual ausente ou não regular');
            if ((await indiceGit('update-index', '--add', '--cacheinfo', m[1], m[2], a.caminho)).err) throw new Error('não foi possível montar teste na árvore anterior');
            caminhos.push(a.caminho);
        }
        const tree = await indiceGit('write-tree');
        if (tree.err || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(tree.stdout.trim())) throw new Error('árvore do refazer inválida');
        const commit = await indiceGit('commit-tree', tree.stdout.trim(), '-m', 'prova isolada do vermelho');
        if (commit.err) throw new Error('não foi possível criar âncora do refazer');
        isolamento = await abrirIsolamento(raiz, `red-${randomUUID()}`, ['prova'], commit.stdout.trim());
        const posto = isolamento.postos[0].dir;
        const resultado = await provarOVermelhoDosTestes({ raiz: posto, criterios: plano.criterios, testes: caminhos, ids: alvo.criterios, arvore: tree.stdout.trim(), rotulo: microtask });
        if (!resultado.ok) throw new Error(`refazer recusado: ${resultado.motivo}`);
        const garantias = await verificarGarantiasDaBase(posto, plano, alvo, tree.stdout.trim(), caminhos, estado.baseRef);
        if (!garantias.ok) throw new Error(`refazer recusado: ${garantias.motivo}`);
        if (garantias.arquivos?.length) resultado.registro.garantiasDaBase = garantias;
        if (await fingerprintDoTrabalho(posto) !== createHash('sha256').update(tree.stdout.trim()).digest('hex')) throw new Error('comando alterou a árvore isolada do vermelho');
        const ramoDepois = await runGit(raiz, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
        if (ramoDepois.err || ramoDepois.stdout.trim() !== estado.ramo || await fingerprintDoTrabalho(raiz) !== fingerprint ||
            JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado, plano, ramo ou árvore mudou durante o refazer');
        const registro = { ...resultado.registro, planoHash: estado.planoHash, planoRevisao: estado.planoRevisao, refeito: true,
            arvoreDaProva: tree.stdout.trim(), baseDaProva: base, arvore: t.arvoreProposta };
        estado.historicoVermelho ??= []; estado.historicoVermelho.push(anterior);
        estado.vermelho = estado.vermelho.map(v => v === anterior ? registro : v);
        t.revisao = null; salvarExecucao(dir, estado);
        const salvo = lerExecucao(raiz, id).estado;
        if (JSON.stringify(salvo.vermelho?.find(v => v.microtask === microtask)) !== JSON.stringify(registro)) throw new Error('prova refeita não foi persistida');
        return { microtask, refeito: true, arvoreDaProva: registro.arvoreDaProva, arquivos: registro.arquivos, comandos: registro.comandos, vermelhoDeImport: registro.vermelhoDeImport, revisaoNecessaria: true };
    } finally {
        try { if (isolamento) await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
        finally { if (temporario) rmSync(temporario, { recursive: true, force: true }); soltarTravaDoLaco(dir); }
    }
}
