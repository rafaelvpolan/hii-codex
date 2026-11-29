import { titulosDeTeste } from './risco.mjs';
import { contemTrecho } from './texto.mjs';
const preenchido = v => typeof v === 'string' && v.trim().length > 0;
const semAcento = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const IMPLICITOS_POR_TIPO = Object.freeze({
    assincrono: Object.freeze([
        { chave: 'criar', rotulo: 'criar o recurso (enfileirar) e devolver o identificador', rx: /\bcria|\benfileir|\bdispar|\binicia/ },
        { chave: 'consultar', rotulo: 'consultar o estado (pendente, em andamento, pronto, falhou)', rx: /\bconsult|\bstatus|\bpolling|\bacompanh/ },
        { chave: 'cancelar', rotulo: 'CANCELAR: o job e o arquivo param e somem, e o cliente pode cancelar', rx: /\bcancel/ },
        { chave: 'abandono', rotulo: 'abandono pelo cliente (sair da tela, fechar, desconectar): o recurso nao fica vivo para ninguem', rx: /\babandon|\bdesmont|\bsair da tela|\bfechar a (?:tela|aba)|\bdesist|\bdesconect/ },
        { chave: 'expirar', rotulo: 'expirar e limpar (arquivo, link assinado, job concluido)', rx: /\bexpir|\blimp|\bttl\b|\bapag|\bremov|\bcleanup/ },
        { chave: 'falha', rotulo: 'falha (erro do job, retry esgotado) chega ao cliente e libera o recurso', rx: /\bfalh|\berro|\bretry|\bnovas? tentativa/ },
        { chave: 'idempotente', rotulo: 'repeticao idempotente (mesmo pedido duas vezes, clique duplo)', rx: /\bidempot|\brepeti|\bduplic|\bmesmo pedido|\bclique duplo/ },
    ]),
    lista: Object.freeze([
        { chave: 'vazio', rotulo: 'lista vazia (sem resultado)', rx: /\bvazi|\bzero resultado|\bsem resultado|\bnenhum resultado/ },
        { chave: 'limite', rotulo: 'limite (tamanho da pagina, ultima pagina, teto)', rx: /\blimite|\blimit\b|\bmaximo|\btamanho da pagina|\bpage ?size|\bultima pagina|\bteto/ },
        { chave: 'ordem', rotulo: 'ordem estavel e deterministica', rx: /\bordem|\border\b|\bestavel|\bsort|\bordena/ },
    ]),
    endpoint: Object.freeze([
        { chave: 'authz', rotulo: 'authz com dois tenants: uma empresa nao ve nem altera a da outra', rx: /\btenant|\bmerchant|\bisolament|\boutra empresa|\bduas empresas|\bauthz|\bautoriz|\b403\b/ },
        { chave: 'erro-status', rotulo: 'erro -> status HTTP (validacao, nao encontrado, falha interna)', rx: /\berro.*status|\bstatus.*erro|\b4\d\d\b|\b5\d\d\b|\bcodigo http|\bvalidacao/ },
    ]),
});
const SINAIS_DO_TIPO = Object.freeze({
    assincrono: /\b(?:jobs?|bullmq|workers?|assincron\w*|polling|csv|xlsx|stream(?:ing)?|link assinado|signed url|presigned|background|em segundo plano)\b|\bexport(?:ar|acao)\b/,
    lista: /\b(?:paginad[oa]s?|paginacao|paginar|pagination|paginate|cursor|listagem|page ?size|limit\/offset)\b/,
    endpoint: /\b(?:endpoint|rota|route|controller)s?\b|\/api\/|@(?:get|post|put|patch|delete)\(/,
});
function textoDaEntrega(plano) {
    const partes = [plano?.objetivo, ...(plano?.microtasks ?? []).flatMap(m => [m?.titulo, m?.instrucao])];
    return semAcento(partes.filter(preenchido).join('\n'));
}
export function tiposDaEntrega(plano) {
    const t = textoDaEntrega(plano);
    return Object.keys(SINAIS_DO_TIPO).filter(tipo => SINAIS_DO_TIPO[tipo].test(t));
}
export function requisitosImplicitos(tipos) {
    return tipos.flatMap(tipo => (IMPLICITOS_POR_TIPO[tipo] ?? []).map(i => ({ tipo, ...i })));
}
export const temTabelaDeRequisitos = plano => Array.isArray(plano?.requisitos);
export function problemaDosRequisitos(plano) {
    if (plano?.requisitos === undefined)
        return null;
    if (!Array.isArray(plano.requisitos))
        return { campo: 'requisitos', mensagem: 'lista de { requisito, teste | criterio | naoSeAplica }' };
    const criterios = new Set((plano.criterios ?? []).map(c => c?.id));
    for (const [i, r] of plano.requisitos.entries()) {
        if (!r || typeof r !== 'object')
            return { campo: `requisitos[${i}]`, mensagem: 'linha precisa ser objeto' };
        if (!preenchido(r.requisito))
            return { campo: `requisitos[${i}].requisito`, mensagem: 'obrigatorio: o que a entrega precisa fazer' };
        const provas = ['teste', 'criterio', 'naoSeAplica'].filter(k => r[k] !== undefined);
        if (!provas.length)
            return { campo: `requisitos[${i}]`, mensagem: `"${r.requisito}" esta SEM PROVA: diga o "teste" que o prova (nome no titulo do teste), o "criterio" do plano que o roda, ou "naoSeAplica" com o motivo` };
        if (provas.length > 1)
            return { campo: `requisitos[${i}]`, mensagem: 'use UMA prova por linha: teste, criterio ou naoSeAplica' };
        const k = provas[0];
        if (!preenchido(r[k]))
            return { campo: `requisitos[${i}].${k}`, mensagem: k === 'naoSeAplica' ? 'justifique: por que este requisito nao se aplica a esta entrega' : 'obrigatorio' };
        if (k === 'criterio' && !criterios.has(r.criterio))
            return { campo: `requisitos[${i}].criterio`, mensagem: `"${r.criterio}" nao e criterio deste plano` };
        if (r.chave !== undefined && !preenchido(r.chave))
            return { campo: `requisitos[${i}].chave`, mensagem: 'texto, ou omita' };
    }
    return null;
}
const cobre = (r, i) => semAcento(r?.chave) === i.chave || i.rx.test(semAcento(`${r?.requisito ?? ''} ${r?.chave ?? ''}`));
export function implicitosSemLinha(plano) {
    const linhas = Array.isArray(plano?.requisitos) ? plano.requisitos : [];
    return requisitosImplicitos(tiposDaEntrega(plano)).filter(i => !linhas.some(r => cobre(r, i)));
}
export function recusaDosRequisitos(plano) {
    const forma = problemaDosRequisitos(plano);
    if (forma)
        return forma;
    if (!temTabelaDeRequisitos(plano))
        return process.env.MOTOR_REQUISITOS_OBRIGATORIOS === '1' && requisitosImplicitos(tiposDaEntrega(plano)).length
            ? { campo: 'requisitos', mensagem: `a entrega e do tipo ${tiposDaEntrega(plano).join(' + ')} e o plano nao traz "requisitos" (MOTOR_REQUISITOS_OBRIGATORIOS=1)` }
            : null;
    const falta = implicitosSemLinha(plano);
    if (!falta.length)
        return null;
    return {
        campo: 'requisitos',
        mensagem: `a entrega e do tipo ${[...new Set(falta.map(f => f.tipo))].join(' + ')} e a tabela nao cobre: ${falta.map(f => `${f.chave} (${f.rotulo})`).join('; ')} — acrescente a linha com o teste/criterio que a prova, ou "naoSeAplica" com o motivo`,
    };
}
export function avisosDosRequisitos(plano) {
    if (temTabelaDeRequisitos(plano))
        return [];
    const tipos = tiposDaEntrega(plano);
    if (!tipos.length)
        return [];
    return [`requisitos: a entrega parece do tipo ${tipos.join(' + ')} e o plano nao traz a tabela "requisitos" (requisito -> teste/criterio que o prova). Comportamentos que costumam ficar de fora: ${requisitosImplicitos(tipos).map(i => i.chave).join(', ')}. Plano antigo segue; plano novo recebe a recusa.`];
}
export function coberturaDosRequisitos(plano, p) {
    if (!temTabelaDeRequisitos(plano))
        return { conferido: false, semProva: [], dispensados: [] };
    const titulos = titulosDeTeste(p.textoDosTestes);
    const semProva = [];
    const dispensados = [];
    for (const [i, r] of plano.requisitos.entries()) {
        if (r.naoSeAplica !== undefined) {
            dispensados.push(`${r.requisito}: ${r.naoSeAplica}`);
            continue;
        }
        if (r.teste !== undefined) {
            if (!titulos.some(t => contemTrecho(t, r.teste)))
                semProva.push(`requisitos[${i}] "${r.requisito}" — teste "${r.teste}" nao aparece em nenhum teste da entrega`);
            continue;
        }
        if (!Array.isArray(p.evidencias)) {
            semProva.push(`requisitos[${i}] "${r.requisito}" — evidencias do criterio ${r.criterio} nao informadas`);
            continue;
        }
        const e = p.evidencias.find(x => x.criterio === r.criterio);
        if (!e)
            semProva.push(`requisitos[${i}] "${r.requisito}" — o criterio ${r.criterio} nao rodou`);
        else if (e.estado !== 'aprovado')
            semProva.push(`requisitos[${i}] "${r.requisito}" — o criterio ${r.criterio} nao passou (${e.estado})`);
    }
    return { conferido: true, semProva, dispensados };
}
export function blocoDosRequisitos(plano, para = 'construir') {
    const linhas = Array.isArray(plano?.requisitos) ? plano.requisitos : [];
    const tipos = tiposDaEntrega(plano);
    if (!linhas.length && !tipos.length)
        return '';
    const pedido = {
        provar: 'Escreva o teste de CADA linha com "teste" (o nome vai no titulo; o motor confere pelo nome). Linha com "criterio" e provada pelo comando do plano.',
        construir: 'O codigo precisa sustentar CADA linha, inclusive cancelar, abandono e limpeza quando ha recurso assincrono: o que nao esta no codigo nao passa no teste.',
        juiz: 'LENTE DE TESTES: confira CADA linha contra o codigo e contra o teste que a prova. Requisito sem prova que passa, prova que nao falharia se o comportamento quebrasse, ou requisito implicito do tipo da entrega que a tabela esqueceu (ex.: cancelar, abandono pelo cliente, expirar, dois tenants) e achado de correcao [c-costura].',
        desenhar: 'Produza (ou confira) a tabela "requisitos": uma linha por requisito do PEDIDO e por comportamento IMPLICITO do tipo da entrega, cada uma com "teste", "criterio" ou "naoSeAplica" + motivo.',
    }[para];
    return [
        'TABELA DE REQUISITOS (requisito -> prova):',
        ...(tipos.length ? [`  tipo(s) da entrega: ${tipos.join(', ')} — implicitos a cobrir: ${requisitosImplicitos(tipos).map(i => i.chave).join(', ')}`] : []),
        ...linhas.map((r, i) => `  ${i + 1}. ${r.requisito} -> ${r.teste !== undefined ? `teste "${r.teste}"` : r.criterio !== undefined ? `criterio ${r.criterio}` : `NAO SE APLICA (${r.naoSeAplica})`}`),
        ...(!linhas.length ? ['  (o plano nao traz a tabela)'] : []),
        pedido,
    ].join('\n');
}
