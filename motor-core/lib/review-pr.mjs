import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pacoteDe } from './vizinhanca.mjs';
const HOSTS_DE_TAREFA = [
    { rx: /notion\.(?:so|site|com)/i, nome: 'Notion' },
    { rx: /atlassian\.net|jira/i, nome: 'Jira' },
    { rx: /linear\.app/i, nome: 'Linear' },
    { rx: /asana\.com/i, nome: 'Asana' },
    { rx: /clickup\.com/i, nome: 'ClickUp' },
    { rx: /trello\.com/i, nome: 'Trello' },
    { rx: /monday\.com/i, nome: 'monday' },
    { rx: /github\.com\/[^/]+\/[^/]+\/issues\/\d+/i, nome: 'GitHub issue' },
];
const REVIEW_QUE_DECIDE = new Set(['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED']);
const shaCurto = sha => String(sha ?? '').slice(0, 7);
export function aprovacoesDoPr(pr) {
    const ultima = new Map();
    const fonte = pr.reviews?.length ? [...pr.reviews].sort((a, b) => String(a.submittedAt ?? '').localeCompare(String(b.submittedAt ?? ''))) : (pr.latestReviews ?? []);
    for (const r of fonte)
        if (REVIEW_QUE_DECIDE.has(r.state))
            ultima.set(r.author?.login ?? '?', r);
    return [...ultima.entries()].filter(([, r]) => r.state === 'APPROVED').map(([login, r]) => {
        const sha = r.commit?.oid ?? '';
        return { login, sha, noHead: !!sha && sha === pr.headRefOid };
    });
}
export function linhaDasAprovacoes(aprovaram, head = '') {
    if (!aprovaram.length)
        return 'APROVACOES (informativo, nao decide a revisao): nenhuma';
    const onde = a => !a.sha ? 'commit nao informado' : a.noHead ? 'no head' : `anterior ao head ${shaCurto(head)}`.trimEnd();
    return `APROVACOES (informativo, nao decide a revisao): ${aprovaram.map(a => `${a.login}${a.sha ? ` @${shaCurto(a.sha)}` : ''} (${onde(a)})`).join(' · ')}`;
}
export function portoesDoPr(pr) {
    const aprovaram = aprovacoesDoPr(pr);
    const quem = aprovaram.map(a => a.login);
    const aprovacoes = aprovaram.length;
    const resposta = (revisar, motivo) => ({ revisar, motivo, aprovacoes, quem, aprovaram });
    if (pr.mergedAt)
        return resposta(false, `o PR ja foi mergeado em ${String(pr.mergedAt).slice(0, 16).replace('T', ' ')}`);
    if (pr.state !== 'OPEN')
        return resposta(false, `o PR nao esta aberto (estado ${pr.state})`);
    if (pr.isDraft)
        return resposta(false, 'o PR esta em rascunho (draft): o autor ainda nao pediu revisao');
    return resposta(true, 'aberto, fora de rascunho, nao mergeado');
}
export function linksDeTarefa(corpo) {
    const urls = [...new Set(String(corpo ?? '').match(/https?:\/\/[^\s)<>\]]+/g) ?? [])];
    return urls.map(url => ({ url, fonte: HOSTS_DE_TAREFA.find(h => h.rx.test(url))?.nome ?? '' })).filter(l => l.fonte);
}
export function escopoDoPr(raiz, arquivos) {
    const porPacote = new Map();
    for (const a of arquivos) {
        const p = pacoteDe(raiz, a);
        porPacote.set(p, (porPacote.get(p) ?? 0) + 1);
    }
    const teste = arquivos.filter(a => /(?:^|\/)(?:tests?|spec|__tests__|fixtures?|e2e)\//i.test(a) || /\.(?:test|spec|int-spec)\.[a-z]+$/i.test(a));
    const doc = arquivos.filter(a => !teste.includes(a) && /\.mdx?$|(?:^|\/)docs?\//i.test(a));
    return {
        pacotes: [...porPacote.entries()].sort((a, b) => b[1] - a[1]).map(([pacote, n]) => ({ pacote, arquivos: n })),
        teste: teste.length,
        doc: doc.length,
        producao: arquivos.length - teste.length - doc.length,
    };
}
export function planoDeVerificacao(d) {
    const obrigatorios = d.criterios.filter(c => c.obrigatorio && c.comando);
    const informativos = d.criterios.filter(c => !c.obrigatorio || !c.comando);
    return [
        `PLANO DE VERIFICACAO — PR #${d.pr.number}`,
        `  ${d.pr.title}`,
        `  ${d.pr.author?.login ?? '?'} · ${d.pr.headRefName} -> ${d.pr.baseRefName} · ${d.pr.changedFiles} arquivo(s), +${d.pr.additions}/-${d.pr.deletions}`,
        '',
        `PORTAO: revisar — ${d.portao.motivo}`,
        linhaDasAprovacoes(d.portao.aprovaram ?? [], d.pr.headRefOid),
        d.passada > 1 ? `PASSADA: ${d.passada}a — a revisao vai CONFERIR os achados da anterior antes de procurar novos` : 'PASSADA: 1a — revisao do zero',
        d.comentarios?.quantos
            ? `COMENTARIOS JA NO PR: ${d.comentarios.quantos} entram no payload para nao serem repetidos${d.comentarios.descartados ? ` · ${d.comentarios.descartados} seu(s) ja respondido(s), descartado(s)` : ''}`
            : 'COMENTARIOS JA NO PR: nenhum',
        d.comentarios?.aviso ? `  AVISO: ${d.comentarios.aviso}` : '',
        '',
        'ONDE SE APLICA:',
        ...d.escopo.pacotes.map(p => `  ${p.pacote.padEnd(28)} ${p.arquivos} arquivo(s)`),
        `  divisao: ${d.escopo.producao} de producao · ${d.escopo.teste} de teste · ${d.escopo.doc} de documentacao`,
        '',
        d.links.length ? 'TAREFA REFERENCIADA NO PR:' : 'TAREFA: o PR nao referencia tarefa nenhuma — o objetivo sai do titulo e do corpo.',
        ...d.links.map(l => `  ${l.fonte}: ${l.url}`),
        '',
        'CONTRATO DESTE REPOSITORIO:',
        ...(d.contrato.citadas.length
            ? d.contrato.citadas.map(c => `  · ${c}`)
            : ['  nenhum contrato associado — associe com: hii contrato <caminho.md>']),
        '',
        'VERIFICACAO DETERMINISTICA (o que o repositorio declara para estes arquivos):',
        ...(obrigatorios.length
            ? obrigatorios.map(c => `  [obrigatorio] ${c.id}: ${c.comando.binario} ${c.comando.argumentos.join(' ')} (em ${c.comando.diretorio})`)
            : ['  nenhuma tool do repositorio cobre os arquivos deste PR']),
        ...informativos.map(c => `  [informativo] ${c.id}${c.naoAplicavel ? `: ${c.naoAplicavel}` : ''}`),
        '',
        'LENTES QUE ESTE DIFF PEDE:',
        ...d.lentes.map(l => `  ${l.id.padEnd(14)} ${l.especialista}`),
        '',
        Number.isFinite(d.estimativa?.equivalenteApiUsd) && d.estimativa.equivalenteApiUsd >= 0
            ? `EQUIVALENTE ESTIMADO DE API: ~US$ ${d.estimativa.equivalenteApiUsd.toFixed(2)} nas lentes; nao representa cobranca do Codex.`
            : 'EQUIVALENTE ESTIMADO DE API: desconhecido; dados ou tarifa insuficientes.',
        '',
        'A CLI Codex ainda nao integra a rodada de revisao de PR.',
    ].filter(l => l !== '').join('\n');
}
export async function comentariosDoPr(executar, raiz, numero) {
    const eu = await executar('gh', ['api', 'user', '--jq', '.login'], { cwd: raiz, timeoutMs: 20000 });
    const inline = await executar('gh', ['api', `repos/{owner}/{repo}/pulls/${numero}/comments`, '--paginate',
        '--jq', '.[] | {id: .id, responde: .in_reply_to_id, autor: .user.login, arquivo: .path, linha: (.line // .original_line), corpo: .body}'], { cwd: raiz, timeoutMs: 45000 });
    const conversa = await executar('gh', ['pr', 'view', String(numero), '--json', 'comments',
        '--jq', '.comments[] | {autor: .author.login, arquivo: "", linha: null, corpo: .body}'], { cwd: raiz, timeoutMs: 30000 });
    const ler = saida => saida.split('\n').filter(l => l.trim()).flatMap(l => { try {
        return [JSON.parse(l)];
    }
    catch {
        return [];
    } });
    const todos = [...(inline.err ? [] : ler(inline.stdout)), ...(conversa.err ? [] : ler(conversa.stdout))];
    const respondidos = new Set(todos.map(x => x.responde).filter(Boolean));
    return {
        comentarios: todos.map(x => ({ ...x, respondido: respondidos.has(x.id) })),
        meuLogin: eu.err ? '' : eu.stdout.trim(),
        lido: !inline.err || !conversa.err,
    };
}
export function resumirComentarios(c, maxCaracteres = 8000) {
    if (!c.lido)
        return { texto: '', quantos: 0, meusAbertos: 0, descartados: 0, aviso: 'nao consegui ler os comentarios do PR — a revisao pode repetir achado que ja existe' };
    const meu = c.meuLogin || '';
    const dosOutros = c.comentarios.filter(x => x.autor !== meu && !x.responde);
    const meusAbertos = c.comentarios.filter(x => x.autor === meu && !x.responde && !x.respondido);
    const descartados = c.comentarios.filter(x => x.autor === meu && x.respondido).length;
    if (!dosOutros.length && !meusAbertos.length) {
        return { texto: '', quantos: 0, meusAbertos: 0, descartados, aviso: '' };
    }
    const linha = x => {
        const onde = x.arquivo ? `${x.arquivo}${x.linha ? `:${x.linha}` : ''}` : '(conversa)';
        return `- ${x.autor} em ${onde}: ${String(x.corpo ?? '').replace(/\s+/g, ' ').trim().slice(0, 300)}`;
    };
    const blocos = [];
    if (dosOutros.length) {
        blocos.push(`ACHADOS QUE OUTRAS PESSOAS JA COMENTARAM NESTE PR (${dosOutros.length}):\n${dosOutros.map(linha).join('\n')}`);
    }
    if (meusAbertos.length) {
        blocos.push(`ACHADOS SEUS DE UMA PASSADA ANTERIOR, AINDA SEM RESPOSTA (${meusAbertos.length}):\n${meusAbertos.map(linha).join('\n')}`);
    }
    let texto = blocos.join('\n\n');
    if (texto.length > maxCaracteres)
        texto = `${texto.slice(0, maxCaracteres)}\n[...comentarios cortados]`;
    return {
        texto: `${texto}\n\nNAO reescreva nenhum destes. Concordando com um, cite "ja levantado por <autor>" e siga para o que ainda nao foi dito.`,
        quantos: dosOutros.length + meusAbertos.length,
        meusAbertos: meusAbertos.length,
        descartados,
        aviso: '',
    };
}
export function revisoesAnteriores(dir) {
    if (!existsSync(dir))
        return [];
    return readdirSync(dir)
        .filter(n => /^veredito-\d+\.json$/.test(n))
        .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
        .flatMap(n => { try {
        return [JSON.parse(readFileSync(join(dir, n), 'utf8'))];
    }
    catch {
        return [];
    } });
}
export function payloadDeReRevisao(anteriores) {
    if (!anteriores.length)
        return { texto: '', passada: 1, achados: 0 };
    const ultima = anteriores.at(-1);
    const achados = (ultima.porLente ?? []).filter(l => l.verdict !== 'APPROVED');
    if (!achados.length)
        return { texto: '', passada: anteriores.length + 1, achados: 0 };
    return {
        passada: anteriores.length + 1,
        achados: achados.length,
        texto: [
            `RE-REVISAO — passada ${anteriores.length + 1}. A passada anterior (${String(ultima.instante ?? '').slice(0, 16).replace('T', ' ')}) deixou estes achados na SUA dimensao e nas outras:`,
            ...achados.map(l => `- [${l.lente}] ${l.verdict}${l.criterio ? ` (${l.criterio})` : ''}: ${String(l.reason).slice(0, 400)}`),
            '',
            'PRIMEIRO: para cada achado ACIMA que seja da SUA dimensao, diga no reason se ele foi CORRIGIDO, se CONTINUA, ou se NAO SE APLICA MAIS (o codigo mudou de forma). Use o diff atual como prova, nao a memoria do que foi dito.',
            'DEPOIS: procure o que e novo. Achado que continua igual nao vira achado novo — ele entra como "continua: <resumo>".',
        ].join('\n'),
    };
}
