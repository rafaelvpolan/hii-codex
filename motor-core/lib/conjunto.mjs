import { blocosDoPatch } from './lotes.mjs';
export const MARCA_DO_CONJUNTO = 'PASSADA DO CONJUNTO';
const ASSINATURA = /^\+\s*(?:export\s+(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\b|@(?:Processor|Process|InjectQueue|OnWorkerEvent|OnQueueEvent|Cron|Interval|Timeout|Controller|Get|Post|Put|Patch|Delete|Injectable|Module|Entity|Column|Index|Unique|Transaction|UseGuards)\b|(?:public|protected)\s+(?:async\s+)?\w+\s*[(<])/;
export function assinaturasPublicas(patch, teto = {}) {
    const porArquivo = teto.porArquivo ?? 12;
    let restante = teto.total ?? 6000;
    const saida = [];
    for (const b of blocosDoPatch(patch)) {
        const linhas = [];
        for (const l of b.texto.split('\n')) {
            if (l.startsWith('+++') || !ASSINATURA.test(l))
                continue;
            const limpa = l.slice(1).trim().slice(0, 200);
            if (restante - limpa.length < 0 || linhas.length >= porArquivo)
                break;
            linhas.push(limpa);
            restante -= limpa.length;
        }
        if (linhas.length)
            saida.push({ caminho: b.caminho, linhas });
    }
    return saida;
}
export function promptDoConjunto(p) {
    const loteDe = new Map();
    for (const l of p.lotes)
        for (const a of l.arquivos)
            loteDe.set(a, l.indice);
    const n = p.totalDeLotes ?? p.lotes.length;
    const arestas = p.arestas.map(([a, b]) => {
        const la = loteDe.get(a);
        const lb = loteDe.get(b);
        const cruza = la && lb && la !== lb;
        return `  ${a} importa ${b}${cruza ? `  <- CRUZA LOTES (${la} -> ${lb})` : la ? `  (lote ${la})` : ''}`;
    });
    return [
        `Voce e o ZAMBOT na ${MARCA_DO_CONJUNTO} — revisor adversarial read-only. O diff foi julgado em ${n} lotes por dependencia; cada auditor viu so o seu. Sua tarefa e a que nenhum lote consegue: procurar CONTRADICAO ENTRE CAMADAS — o que um arquivo assume do outro e o outro nao garante (retry e tentativa, removeOnFail, marca d'agua, transacao, chave de cache, codigo HTTP, formato de id, quem trata o erro).`,
        `TAREFA (objetivo da execucao): "${p.objetivo}"`,
        '',
        `ARQUIVOS ALTERADOS:\n${p.nomes || '(nenhum)'}`,
        '',
        'RESUMO DE CADA LOTE (o veredito de quem julgou o lote):',
        ...p.lotes.map(l => `  [${l.rotulo ?? `lote ${l.indice} de ${n}`}] ${l.arquivos.join(', ')}\n    ${l.veredito ? `${l.veredito.verdict}${l.veredito.criterio ? ` [${l.veredito.criterio}]` : ''}: ${l.veredito.reason}` : l.nota ? `(${l.nota})` : '(sem veredito: o lote sera julgado com este pedido)'}`),
        '',
        `PONTOS DE INTERACAO (quem importa quem dentro do diff):\n${arestas.length ? arestas.join('\n') : '  (nenhum import entre arquivos do diff — procure a costura por nome: fila, rota, chave, evento)'}`,
        '',
        `ASSINATURAS PUBLICAS ACRESCENTADAS:\n${p.assinaturas.length ? p.assinaturas.map(a => `  ${a.caminho}\n${a.linhas.map(l => `    ${l}`).join('\n')}`).join('\n') : '  (nenhuma)'}`,
        ...(p.tabelas ? ['', p.tabelas] : []),
        '',
        'Onde um lote disse "este lote nao mostra X", procure X nos outros lotes e responda. Leia os arquivos no repositorio quando precisar (Read/Grep), sem editar.',
        ...(p.regras ? ['', p.regras] : []),
        '',
        'Responda APENAS um JSON em uma unica linha, sem prosa antes ou depois:',
        '{"verdict":"APPROVED|CONDITIONAL|BLOCKED","reason":"a contradicao achada, com os arquivos dos dois lados — ou por que as camadas fecham","criterio":"id do criterio violado, ou vazio","questions":[{"q":"pergunta","opcoes":["A","B"]}]}',
        'Escreva reason e questions em portugues do Brasil.',
    ].join('\n');
}
