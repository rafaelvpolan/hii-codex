export const COMANDOS_CURTOS = Object.freeze(['despachar', 'feito', 'zambot', 'revisar', 'evidencias', 'fechar', 'estado', 'rodar']);
export const MAX_LINHAS_DO_RESUMO = 30;
export const CURTA_O_BASTANTE = 600;
const MAX_CHARS_DA_LINHA = 240;
const COMECO = /^\s*(?:zambot[: (]|POR LENTE|evidencias do plano|entrega certificada|certificado:|custo por papel|microtask \S+|MICROTASK \S+ —|reparo aberto|a correcao virou|CORRECAO \(volta|ACHADOS|DECIDIDO|OBSERVACOES|proximo:|depois:|PARE|ATENCAO|AVISO|VERMELHO|RED |resumo do agente|revisao incremental|gate incremental|LENTE DA MICROTASK|PASSADA DO CONJUNTO|■|\[(?:FALHOU|INCONCLUSIVO|TABELAS FALTAM)|(?:APPROVED|CONDITIONAL|BLOCKED|MUDA)\s|\[c-[a-z-]+\]|execucao \S+ —|plano:|onda \d+:|evidencia:|zambot: |lentes da microtask|ACHADO DE CORRECAO|PLANO INCOMPLETO|valvulas usadas|teto|volta \d+ ·|Desenhar:|o fecho|o gate|o despacho recusou|o laco vai|onda com|onda concluida|confirme com|Para comecar|tetos:|freio de seguranca|agentes estimados|custo estimado|plano aprovado pelo humano|aprovacao do plano|autoaprovacao:|gasto ja registrado|CUSTO D|AGENTES DA ONDA|INTEGRACAO|[✓✗] |o teste do vermelho|a prova do vermelho|criterio obrigatorio reprovou|todas as microtasks|MICROTASK reparo|o aval, a evidencia)/;
const MEIO = /HALTED|PAROU|recusad|NAO fechou|nao prova nada|inconclusiv|teto do Desenhar|teto ABSOLUTO|FECHAR VAI RECUSAR|sobra insuficiente|nao executou|NAO executou/i;
const RUIDO = /^\s*(?:[│┌└├⟳]|despachando \d|contrato no payload|base do repositorio no payload|aprendizados deste repositorio|diff em \d+ lotes|reparo dirigido|log: |onda \d+: \S+ \[|PROVA DO VERMELHO:|LENTE DA MICROTASK: esta microtask|ACHADOS DE CORRECAO \(corrija)|^\s{4,}\S/;
const cortar = l => (l.length > MAX_CHARS_DA_LINHA ? `${l.slice(0, MAX_CHARS_DA_LINHA - 1)}…` : l);
export function linhasQueImportam(texto) {
    const vistas = new Set();
    const saida = [];
    for (const bruta of String(texto ?? '').split('\n')) {
        const l = bruta.replace(/\s+$/, '');
        if (!l.trim() || RUIDO.test(l))
            continue;
        if (!COMECO.test(l) && !MEIO.test(l))
            continue;
        const c = cortar(l);
        if (vistas.has(c))
            continue;
        vistas.add(c);
        saida.push(c);
    }
    return saida;
}
function ondeNoTrecho(trecho) {
    const m = [...String(trecho ?? '').matchAll(/([\w@.\/-]+\.(?:tsx?|jsx?|mjs|cjs|php|py|go|rs|java|kt|rb|sql|vue))(?::(\d+))?/gi)];
    const por = new Map();
    for (const x of m) {
        const nome = x[1];
        if (!por.has(nome) || (!por.get(nome) && x[2]))
            por.set(nome, x[2] ?? '');
    }
    return [...por.entries()].slice(0, 2).map(([n, l]) => (l ? `${n}:${l}` : n));
}
export function linhasDosAchados(achados) {
    const itens = achados ?? [];
    const linhas = itens.slice(0, 8).map(a => {
        const onde = ondeNoTrecho(a.trecho);
        const declarados = (a.arquivos ?? []).slice(0, 2);
        // Abrevia apenas quando o nome declarado identifica um único caminho; o
        // caminho completo permanece no texto para não confundir homônimos.
        const curto = onde.length === 1 && declarados.length === 1 && typeof declarados[0] === 'string' && !declarados[0].includes('/') &&
            onde[0].split(':')[0].split('/').at(-1) === declarados[0];
        const linha = curto ? onde[0].match(/:\d+$/)?.[0] ?? '' : '';
        const lugar = curto ? declarados[0] + linha : onde.length ? onde.join(', ') : declarados.join(', ');
        let trecho = String(a.trecho ?? '').replace(/\s+/g, ' ').slice(0, 110);
        if (curto && !trecho.startsWith(onde[0])) trecho = `${onde[0]} ${trecho}`;
        const marca = a.decidido ? ' (decidido)' : a.inconsistenciaClasse ? ' (classe e classificacao inconsistentes)' : a.observacao ? ' (observacao)' : '';
        return cortar(`  - [${a.classe}]${marca}${lugar ? ` ${lugar}` : ''} — ${trecho}`);
    });
    if (itens.length > 8) linhas.push(`  … ${itens.length - 8} achado(s) não exibido(s) no resumo`);
    return linhas;
}
export function resumirSaida(comando, texto, extra = {}) {
    if (String(texto ?? '').length <= CURTA_O_BASTANTE) {
        return [
            String(texto ?? '').replace(/\s+$/, ''),
            ...(extra.achados?.length ? ['achados (classe, onde):', ...linhasDosAchados(extra.achados)] : []),
            ...(extra.detalhe ? [`detalhe: ${extra.detalhe} (${String(texto ?? '').length} caracteres, a saida inteira)`] : []),
        ].join('\n');
    }
    let linhas = linhasQueImportam(texto);
    if (comando === 'estado') {
        const corpo = String(texto ?? '').split('\ndiario (ultimas')[0].split('\n').filter(l => l.trim()).map(cortar);
        const diario = String(texto ?? '').split('\n').filter(l => /^\s{2}\d{4}-\d{2}-\d{2}T/.test(l)).slice(-3).map(l => cortar(l));
        linhas = [...corpo.filter(l => !/estado em:/.test(l)), ...(diario.length ? ['diario (ultimas 3):', ...diario] : [])];
    }
    const achados = extra.achados?.length ? ['achados (classe, onde):', ...linhasDosAchados(extra.achados)] : [];
    const ehProximo = l => /^\s*proximo:/.test(l);
    const ehDepois = l => /^\s*depois:/.test(l);
    const iUltimo = linhas.map(ehProximo).lastIndexOf(true);
    const proximos = iUltimo < 0 ? [] : [linhas[iUltimo], ...(ehDepois(linhas[iUltimo + 1] ?? '') ? [linhas[iUltimo + 1]] : [])];
    const resto = linhas.filter(l => !ehProximo(l) && !ehDepois(l));
    const cabe = Math.max(5, MAX_LINHAS_DO_RESUMO - achados.length - proximos.length);
    const corpo = resto.length > cabe ? [`  … (+${resto.length - cabe + 1} linha(s) antes, no detalhe)`, ...resto.slice(resto.length - cabe + 1)] : resto;
    return [
        ...corpo,
        ...achados,
        ...proximos,
        ...(extra.detalhe ? [`detalhe: ${extra.detalhe} (${String(texto ?? '').length} caracteres; "--detalhe" imprime tudo)`] : []),
    ].join('\n');
}
export function querResumo(comando, resto) {
    if (!COMANDOS_CURTOS.includes(String(comando)))
        return false;
    if (resto.includes('--detalhe'))
        return false;
    if (resto.some(a => ['--plano-json', '--prompt', '--pr'].includes(a)))
        return false;
    return true;
}
