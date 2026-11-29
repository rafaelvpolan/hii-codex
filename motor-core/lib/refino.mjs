import { join } from 'node:path';
import { despacharEspecialista } from './harness.mjs';
import { decidirEspecs, lerElenco } from './despacho.mjs';
import { vizinhancaDe } from './vizinhanca.mjs';
import { contratoParaOsArquivos } from './contrato-do-repo.mjs';
import { FONTE_DA_BIBLIOTECA } from './zambot.mjs';
export const GARANTIAS_DO_REFINO = [
    'GARANTIAS DO COMPORTAMENTO PRESERVADO — ANTES de mexer em qualquer arquivo:',
    '- Liste o que os arquivos a organizar garantem HOJE para quem os usa: rota, resposta, codigo HTTP, cabecalho, chave de cache, formato, export publico, efeito de fila/job.',
    '- Para cada garantia, o teste que a cobre (arquivo e nome). Garantia sem teste: escreva o teste ANTES de mexer — ele passa agora e tem de continuar passando depois.',
    '- Mover, renomear ou extrair nao pode mudar nenhuma delas. Se uma mudar, voce saiu do refino.',
    '- No resumo final, a lista "garantia -> teste" (marque os testes que voce escreveu).',
].join('\n');
export function promptDoRefino(p) {
    return [
        `Voce e ${p.spec.nome}, e esta tarefa e de ORGANIZACAO, nao de feature.`,
        '',
        `OBJETIVO DA ENTREGA (ja implementada): ${p.objetivo}`,
        `ARQUIVOS A ORGANIZAR: ${p.arquivos.join(', ')}`,
        '',
        p.vizinhanca,
        '',
        p.contrato,
        '',
        GARANTIAS_DO_REFINO,
        '',
        p.tabelas ?? '',
        '',
        p.aprendizados ?? '',
        '',
        FONTE_DA_BIBLIOTECA,
        '',
        'O QUE FAZER:',
        '- Mover cada coisa para onde este projeto a guarda: estado, helper, constante, tipo, barrel.',
        '- Usar o nome que este projeto usa, mesmo que voce preferisse outro.',
        '- Reusar o que ja existe ao lado antes de criar arquivo novo.',
        '- Quando o contrato e a vizinhanca discordarem, siga as instrucoes de maior prioridade e relate a divergencia no resumo.',
        '',
        'O QUE NAO FAZER:',
        '- Nao mude comportamento observavel. Se mudou, virou feature e saiu do escopo.',
        '- Nao reorganize arquivo que a tarefa nao tocou.',
        '- Nao rode comando de verificacao: quem roda e o motor, depois de voce.',
        '',
        'Escreva em portugues do Brasil.',
        'Termine com um resumo de 1 a 3 linhas: o que moveu, o que reusou, e onde contrato e vizinhanca discordaram — e a lista "garantia -> teste".',
    ].filter(Boolean).join('\n');
}
export async function despacharRefino(req) {
    const elenco = lerElenco(req.raiz);
    const porArea = decidirEspecs({ raiz: req.raiz, arquivos: req.arquivos, titulo: 'organizar estrutura' }, { ...elenco, maxPorFase: 1 });
    const estrutural = elenco.especialistas.find(e => e.id === 'lina');
    if (!estrutural && !(porArea[0]?.id && porArea[0].motivo === 'arquivo do diff')) throw new Error('especialista estrutural ausente');
    const escolhido = porArea[0]?.id && porArea[0].motivo === 'arquivo do diff' ? porArea[0] : {
        ...estrutural,
        nome: estrutural.nome ?? estrutural.id,
        perfil: porArea[0]?.perfil ?? { nome: 'executor', modelo: 'padrao-cli-codex', effort: 'high' },
        escopo: 'escreve',
        arquivos: [...req.arquivos],
        motivo: 'nenhuma area especifica casou; estrutura geral',
    };
    if (escolhido.escopo !== 'escreve') throw new Error('refino exige especialista escritor');
    const vizinhanca = vizinhancaDe(req.raiz, req.arquivos);
    const contrato = contratoParaOsArquivos(req.raiz, req.arquivos);
    process.stdout.write(`  vizinhanca: ${vizinhanca.pacotes.length} pasta(s) lida(s) do disco · contrato: ${contrato.citadas.length} secao(oes)\n`);
    for (const aviso of contrato.avisos ?? []) process.stderr.write(`motor: AVISO ${aviso}\n`);
    const r = await despacharEspecialista({
        raiz: req.raiz,
        spec: escolhido,
        prompt: promptDoRefino({ objetivo: req.objetivo, arquivos: req.arquivos, vizinhanca: vizinhanca.texto, contrato: contrato.texto, spec: escolhido, tabelas: req.tabelas, aprendizados: req.aprendizados }),
        dirLog: join(req.dir, 'agentes'),
        rotulo: req.rotulo,
        tetoUsd: req.tetoUsd ?? null,
    });
    return { r, spec: escolhido, vizinhanca, contrato };
}
