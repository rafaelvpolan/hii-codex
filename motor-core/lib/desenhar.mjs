import { classesDeCorrecao, idsDeCorrecao, lerCriterios, normalizarId } from './zambot.mjs';
import { blocoDasTabelas } from './risco.mjs';
import { blocoDoConsumidor } from './contratos.mjs';
export function blocoDasMicrotasksParaODesenhar(plano, m) {
    const outras = (Array.isArray(plano?.microtasks) ? plano.microtasks : []).filter(x => x && x.id !== m?.id);
    if (!outras.length)
        return '';
    return [
        `MICROTASKS QUE ESCREVEM, NA REVISAO ATUAL DO PLANO${plano?.revisao ? ` (revisao ${plano.revisao})` : ''} — e isto que o seu corte tem de sustentar; instrucao ou arquivo que contradiga o corte e achado de correcao:`,
        ...outras.flatMap((x, i) => [
            `  ${i + 1}. ${x.id} — ${x.titulo ?? ''}`,
            `     arquivos: ${(x.arquivos ?? []).join(', ') || '(nenhum previsto)'}`,
            `     instrucao: ${String(x.instrucao ?? '').replace(/\s+/g, ' ')}`,
        ]),
    ].join('\n');
}
const MAX_LINHAS_DE_ACHADO = 20;
const TAMANHO_DA_LINHA = 320;
export function checklistDoDesenho() {
    let criterios = [];
    let classes;
    try {
        const c = lerCriterios();
        criterios = c.criterios;
        classes = classesDeCorrecao(c);
    }
    catch {
        classes = classesDeCorrecao({ criterios: [] });
    }
    return classes.map(id => {
        const c = criterios.find(x => x.id === id);
        return { id, titulo: c?.titulo ?? id, checa: String(c?.checa ?? '').replace(/\s+/g, ' ').slice(0, 160) };
    });
}
export function blocoDaVarreduraDoDesenhar(anteriores = []) {
    const lista = checklistDoDesenho().map(c => `  - [${c.id}] ${c.titulo}${c.checa ? `: ${c.checa}` : ''}`);
    const linhas = anteriores.flatMap((a, i) => (a.achadosLinhas ?? []).map(l => `  passada ${i + 1}: ${l}`));
    return [
        'VARREDURA COMPLETA ANTES DE ENCERRAR — cada passada sua custa ~US$ 4-5 e ~10 minutos, e a ordem do motor e UMA passada que resolva: percorra TODAS as classes abaixo, uma a uma, contra o plano, as tabelas e o consumidor, ANTES de escrever o veredito, e devolva TODOS os achados de TODAS as classes de uma vez — um por linha, "[<classe>] <onde> — <achado e o que mudar>". Classe sem achado: "conferi <classe>: nada a apontar" (sem colchete). Achado que voce deixa para a proxima passada e defeito seu, nao do plano. SO REPROVA (id de classe entre colchetes) o que tem prova: (i) contradicao com o pedido, com o codigo existente ou com o contrato do consumidor (cite arquivo:linha do que ja existe), (ii) plano que nao cobre um requisito do pedido, (iii) criterio que nao executa ou passa sem provar. Requisito, campo, limite ou validacao que o pedido NAO pede e sugestao: linha "[nota] <onde> — <sugestao>", sem id de classe — o motor a leva ao humano e nao abre revisao do plano por ela.',
        ...lista,
        ...(linhas.length ? [
            '',
            'ACHADOS DAS PASSADAS ANTERIORES (o plano foi revisado para resolve-los) — confira CADA um contra a revisao ATUAL: resolvido ("resolvido: <o que mudou>") ou ainda aberto (reaponte com o mesmo colchete). Achado ja resolvido NAO volta, e a mesma classe nao e achado novo so por reaparecer. Achado NOVO vale quando vem de trecho que a revisao mudou; se o defeito ja existia na passada anterior, escreva "ACHADO TARDIO" na linha — a varredura completa existia para isso nao acontecer.',
            'FORMATO DA CONFERENCIA: sob o titulo "Achados das passadas anteriores", uma linha por achado resolvido, exatamente "- resolvido: [<classe>] <o que mudou>" — a palavra "resolvido:" ANTES do colchete, sem "p1 [<classe>]" nem outro marcador de passada no lugar dela. O achado ainda aberto NAO fica nessa secao: reaponte-o sob "Achados desta passada", no formato da varredura ("[<classe>] <onde> — <achado e o que mudar>"). O veredito e o resumo nao repetem o colchete de classe: o achado vai so na linha dele.',
            ...linhas,
        ] : []),
    ].join('\n');
}
export function blocoDoDesenhar(raiz, plano, m, opcoes = {}) {
    return [blocoDasTabelas(plano, 'desenhar'), blocoDoConsumidor(raiz, plano, 'desenhar', opcoes), blocoDasMicrotasksParaODesenhar(plano, m), blocoDaVarreduraDoDesenhar(opcoes.passadas ?? [])].filter(Boolean).join('\n\n');
}
export function linhasDeAchadoDoDesenho(texto) {
    return linhasComClasseDoDesenho(texto).slice(0, MAX_LINHAS_DE_ACHADO).map(l => l.slice(0, TAMANHO_DA_LINHA));
}
const TITULO_MARKDOWN = /^#{1,6}\s+(.*)$/;
const TITULO_NEGRITO = /^(?:\*\*|__)(.+?)(?:\*\*|__)/;
const SECAO_ATUAL = /\b(?:achados? (?:desta|nesta) passada|achados? novos?|novos achados|varredura)\b/;
const SECAO_ANTERIORES = /\b(?:passadas? anteriores?|achados anteriores)\b/;
const MARCA_DE_PASSADA = /^(?:p|passada)\s*\d+(?:\s+(?:e\s+)?(?:(?:p|passada)\s*)?\d+)*$/;
const AINDA_ABERTO = /\b(?:(?:ainda|continua|continuam|segue|seguem|permanece|permanecem)\s+(?:em\s+)?abert[oa]s?|em aberto)\b/;
const RESUMO = /^(?:veredito|resumo)\b/;
function tituloDaLinha(linha) {
    const m = linha.match(TITULO_MARKDOWN) ?? linha.match(TITULO_NEGRITO);
    return m ? semAcento(m[1]) : null;
}
function secaoDoTitulo(titulo) {
    if (SECAO_ATUAL.test(titulo))
        return 'atual';
    return SECAO_ANTERIORES.test(titulo) ? 'anteriores' : null;
}
function comecaPorMarcaDePassada(linha) {
    const s = semAcento(linha);
    const colchete = s.search(/\[\s*c[-_][^\]\s]{1,40}\s*\]/);
    if (colchete < 0)
        return false;
    return MARCA_DE_PASSADA.test(s.slice(0, colchete).replace(/[`*_~>#:;()\-—–.,/]/g, ' ').replace(/\s+/g, ' ').trim());
}
function linhaDeAindaAberto(linha) {
    const s = semAcento(linha);
    return AINDA_ABERTO.test(s) || NAO_RESOLVIDO.test(s);
}
export function linhasComClasseDoDesenho(texto) {
    let secao = null;
    const candidatas = [];
    let aberta = null;
    for (const bruta of String(texto ?? '').split('\n')) {
        const l = bruta.replace(/\s+/g, ' ').trim();
        if (!l) {
            if (aberta?.paragrafo)
                aberta = null;
            continue;
        }
        const titulo = tituloDaLinha(l);
        if (titulo !== null)
            secao = secaoDoTitulo(titulo);
        if (!classesDaLinha(l).length) {
            const continua = /^\s+\S/.test(bruta) || (aberta?.paragrafo && /^[-*]\s/.test(bruta));
            if (aberta && titulo === null && continua)
                aberta.l = `${aberta.l} ${l.replace(/^[-*]\s+/, '')}`;
            else
                aberta = null;
            continue;
        }
        aberta = null;
        if (linhaDeResolvido(l))
            continue;
        const conferencia = (secao === 'anteriores' || (secao !== 'atual' && comecaPorMarcaDePassada(l))) && !linhaDeAindaAberto(l);
        if (conferencia)
            continue;
        const candidata = { l, resumo: RESUMO.test(semAcento(l).replace(/^[\s>*_#`-]+/, '')) };
        candidatas.push(candidata);
        if (!/^\s/.test(bruta))
            aberta = Object.assign(candidata, { paragrafo: !/^(?:[-*]|\d+[.)])\s/.test(bruta) });
    }
    const classesDosAchados = new Set(candidatas.filter(c => !c.resumo).flatMap(c => classesDaLinha(c.l)));
    return candidatas.filter(c => !c.resumo || classesDaLinha(c.l).some(x => !classesDosAchados.has(x))).map(c => c.l);
}
const RESOLVIDO = /\bresolvid[oa]s?\b/;
const NAO_RESOLVIDO = /\b(?:nao|nem|parcialmente|meio)\s+(?:(?:foi|foram|esta|estao|ficou|ficaram|esta sendo)\s+)?resolvid/;
export function linhaDeResolvido(linha) {
    const s = semAcento(linha);
    const colchete = s.search(/\[\s*c[-_][^\]\s]{1,40}\s*\]/);
    if (colchete < 0)
        return false;
    const antes = s.slice(0, colchete).replace(/[`*_~>#]/g, ' ').replace(/\s+/g, ' ');
    return RESOLVIDO.test(antes) && !NAO_RESOLVIDO.test(antes);
}
const CITA_O_QUE_EXISTE = /[\w@./-]+\.(?:ts|tsx|js|jsx|mjs|cjs|json|md|mdx|php|py|sql|scss|css|ya?ml):\d+/i;
const CONTRADIZ = /\b(?:contradiz|contradicao|contradizem|conflita|conflito com|diverge|divergem|incompativel|incompativeis|nao bate|nao batem|o pedido (?:diz|pede|exige|manda)|pedido pede|pelo pedido|o consumidor (?:aceita|so aceita|exige|espera|le|usa|trata)|o codigo (?:atual|existente)|a base (?:ja|atual)|regressao da base)\b/;
const NAO_COBRE_O_PEDIDO = /\b(?:nao cobre|nao cobriu|nao cobrem|falta cobrir|sem cobertura|requisito do pedido|item \d+ do pedido|o plano omite|plano nao tem|nenhuma microtask cobre)\b/;
const NAO_EXECUTA = /\b(?:nao executa|nao executavel|nao roda|nao rodam|nao compila|nao compilam|falha ao rodar|reprova no (?:lint|tsc|typecheck|jest)|quebra o (?:lint|build|tsc)|passa verde|passam verde|nao prova|nao provam|nunca falha|inalcancavel|eslint|core lint)\b/;
const ACRESCENTA_EXIGENCIA = /\b(?:acrescent\w*|adicion\w*|inclu[ai]\w*|exij\w*|exigir|defina|declare|explicite|documente|lance|lancar|rejeit\w*|recus\w*|valid\w*|limit\w*|teto|aceit\w+|permite|nao (?:diz|declara|define|especifica|menciona|trata|tem regra)|sem (?:validacao|aviso|erro|limite|teto|guarda)|fica indefinid\w*|comportamento (?:acima|abaixo|indefinido))\b/;
const CLASSES_DE_COMPORTAMENTO = ['c-concorrencia', 'c-regressao-base'];
export function classificarLinhaDoDesenho(linha) {
    const bruta = String(linha ?? '');
    if (/^\s*[-*]?\s*\[nota\]/i.test(bruta))
        return { classe: 'nota', porque: 'marcada como nota pelo proprio projetista' };
    const baixa = semAcento(bruta).replace(/\s+/g, ' ');
    if (CITA_O_QUE_EXISTE.test(baixa))
        return { classe: 'correcao', porque: '(i) cita arquivo:linha do que ja existe' };
    if (CONTRADIZ.test(baixa))
        return { classe: 'correcao', porque: '(i) contradiz o pedido, o codigo ou o consumidor' };
    if (NAO_COBRE_O_PEDIDO.test(baixa))
        return { classe: 'correcao', porque: '(ii) o plano nao cobre um requisito do pedido' };
    if (NAO_EXECUTA.test(baixa))
        return { classe: 'correcao', porque: '(iii) criterio que nao executa ou nao prova' };
    if (classesDaLinha(bruta).some(c => CLASSES_DE_COMPORTAMENTO.includes(c)))
        return { classe: 'correcao', porque: 'defeito de comportamento (concorrencia, regressao da base): nao vira nota por texto' };
    if (ACRESCENTA_EXIGENCIA.test(baixa))
        return { classe: 'nota', porque: 'sugestao: acrescenta requisito, campo, limite ou validacao que o pedido nao pede, sem contradizer nada que existe' };
    return { classe: 'correcao', porque: 'sem sinal de exigencia nova: fica como correcao (fail-closed)' };
}
const semAcento = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const palavras = s => new Set(semAcento(s).replace(/\[[^\]]*\]/g, ' ').match(/[a-z0-9_]{4,}/g) ?? []);
const classesDaLinha = l => idsDeCorrecao({ verdict: 'CONDITIONAL', reason: l, criterio: '' }).map(normalizarId);
export function mesmoAchado(a, b) {
    const ca = classesDaLinha(a);
    if (!ca.some(c => classesDaLinha(b).includes(c)))
        return false;
    const pa = palavras(a);
    const pb = palavras(b);
    if (!pa.size || !pb.size)
        return false;
    const comuns = [...pa].filter(x => pb.has(x)).length;
    return comuns / (pa.size + pb.size - comuns) >= 0.5;
}
export function classificarAchados(linhas, anteriores) {
    const antes = anteriores.flatMap(a => a.achadosLinhas ?? []);
    const repetidos = linhas.filter(l => antes.some(x => mesmoAchado(l, x)));
    const novos = linhas.filter(l => !repetidos.includes(l));
    const classesAntes = new Set(antes.flatMap(classesDaLinha));
    return { repetidos, novos, deMesmaClasse: novos.filter(l => classesDaLinha(l).some(c => classesAntes.has(c))) };
}
export function reabertosDeClasseResolvida(linhas, anteriores) {
    if (anteriores.length < 2)
        return [];
    const ultima = anteriores.at(-1)?.achadosLinhas ?? [];
    const maisAntigas = anteriores.slice(0, -1).flatMap(a => a.achadosLinhas ?? []);
    return linhas.filter(l => !ultima.some(x => mesmoAchado(l, x)) && maisAntigas.some(x => mesmoAchado(l, x)));
}
export function separarAchadosDoDesenho(texto, anteriores = []) {
    const limpar = l => l.replace(/\s+/g, ' ').trim();
    const todas = String(texto ?? '').split('\n').map(limpar).filter(Boolean);
    const comClasse = linhasComClasseDoDesenho(texto).filter(l => !/^[-*]?\s*\[nota\]/i.test(l));
    const reabertos = new Set(reabertosDeClasseResolvida(comClasse.map(l => l.slice(0, TAMANHO_DA_LINHA)), anteriores));
    const correcoes = [];
    const notas = [];
    for (const l of comClasse.slice(0, MAX_LINHAS_DE_ACHADO)) {
        const curta = l.slice(0, TAMANHO_DA_LINHA);
        const c = classificarLinhaDoDesenho(l);
        if (reabertos.has(curta))
            notas.push({ linha: curta, porque: 'reabre achado de classe ja resolvida numa passada anterior: nao reabre' });
        else if (c.classe === 'nota')
            notas.push({ linha: curta, porque: c.porque });
        else
            correcoes.push(curta);
    }
    for (const l of todas.filter(l => /^[-*]?\s*\[nota\]/i.test(l)).slice(0, MAX_LINHAS_DE_ACHADO))
        notas.push({ linha: l.slice(0, TAMANHO_DA_LINHA), porque: 'marcada como nota pelo proprio projetista' });
    return { correcoes, notas };
}
export function passadaSemProgresso(feitas) {
    const ultima = feitas.at(-1);
    const anterior = feitas.at(-2);
    if (!ultima?.achadosLinhas?.length || !anterior?.achadosLinhas?.length)
        return false;
    return ultima.achadosLinhas.every(l => anterior.achadosLinhas.some(x => mesmoAchado(l, x)));
}
export function politicaDoDesenhar(estado) {
    const p = estado?.modoDeTrabalho?.desenhar;
    return p === 'nao' || p === 'uma' || p === 'completo' ? p : null;
}
const umaSo = estado => ['nao', 'uma'].includes(politicaDoDesenhar(estado));
const maxDoHumano = env => {
    const n = Number(env.MOTOR_DESENHAR_MAX);
    return Number.isInteger(n) && n >= 1 ? n : null;
};
export function maxDoDesenhar(env = process.env, estado = null) {
    return maxDoHumano(env) ?? (umaSo(estado) ? 1 : 2);
}
export const TETO_ABSOLUTO_DO_DESENHAR = 4;
export function maxAbsolutoDoDesenhar(env = process.env, estado = null) {
    if (maxDoHumano(env) === null && umaSo(estado))
        return 1;
    return Math.max(TETO_ABSOLUTO_DO_DESENHAR, maxDoDesenhar(env, estado));
}
export function paradaDoDesenhar(estado, projetistas, env = process.env) {
    const feitas = passadasDoDesenhar(estado, projetistas);
    const teto = maxAbsolutoDoDesenhar(env, estado);
    if (feitas.length < teto || !feitas.at(-1)?.achadosDeCorrecao?.length)
        return null;
    return `o Desenhar chegou ao teto absoluto (${feitas.length} passada(s), maximo ${teto}) e a ultima AINDA aponta achado de correcao no contrato (${feitas.at(-1).achadosDeCorrecao.join(', ')}) — o motor para no humano${estado.autoaprovacao && !estado.autoaprovacao.desligadaEm ? ', e a autoaprovacao dos planos desta execucao fica DESLIGADA (E-189)' : ''}: ${COMO_DECIDIR} ${DUAS_FALAS_NO_TETO}`;
}
export const FORMATO_DE_ASSUMIR = 'ASSUMO o contrato do Desenhar como esta';
export const FORMATO_DA_APROVACAO_DA_REVISAO = 'APROVO o plano revisao <n> (hash <h>)';
const DUAS_FALAS_NO_TETO = `No teto, a revisao do plano reabre um Desenhar que NAO roda mais: quem revisa o plano pede ao humano as DUAS falas de uma vez, na mesma mensagem — "${FORMATO_DA_APROVACAO_DA_REVISAO}" e "${FORMATO_DE_ASSUMIR}" (entao "hii assumir --confirmo" e "hii rodar --confirmo": o despacho fecha o Desenhar com a passada assumida, sem passada nova); sem o ASSUMO, so o humano subindo MOTOR_DESENHAR_MAX tira o Desenhar do teto.`;
const COMO_DECIDIR = `mostre ao humano o que o Desenhar ainda aponta e peca a decisao dele — assumir o contrato como esta ("${FORMATO_DE_ASSUMIR}", e entao "hii assumir --confirmo \"<a fala dele>\"") ou rever o plano ("hii plano <arquivo>", aprovado por ele: a revisao com o Desenhar reabre a passada, salvo no teto absoluto, que so o humano sobe com MOTOR_DESENHAR_MAX; a revisao sem o Desenhar vale se a autorizacao dela vier da fala dele). MOTOR_DESENHAR_SEGUE=1 sem a fala dele nao vale.`;
export function contratoAssumido(estado, projetistas) {
    const a = estado?.contratoAssumido;
    const feitas = passadasDoDesenhar(estado, projetistas);
    return a && a.passada === feitas.length && feitas.length > 0 ? a : null;
}
function aprovadaPeloHumano(estado) {
    const a = estado?.autorizacaoDoLaco;
    return !!(a && a.planoHash && a.planoHash === estado.planoHash && !a.autoaprovada && a.prova?.verificada);
}
export function recusaPorContratoAberto(estado, projetistas, quem, p = {}) {
    const ultima = passadasDoDesenhar(estado, projetistas).at(-1);
    if (!ultima?.achadosDeCorrecao?.length || contratoAssumido(estado, projetistas))
        return null;
    if (p.planoSemDesenhar && aprovadaPeloHumano(estado))
        return null;
    return `${quem} escreve, e a ultima passada do Desenhar AINDA aponta achado de correcao no contrato (${ultima.achadosDeCorrecao.join(', ')}) — quem escreve nao abre com o contrato reprovado (E-189): ${COMO_DECIDIR}`;
}
export function paradaPorContratoReprovado(estado, projetistas, env = process.env) {
    const ultima = passadasDoDesenhar(estado, projetistas).at(-1);
    if (!ultima?.achadosDeCorrecao?.length)
        return null;
    if (contratoAssumido(estado, projetistas))
        return null;
    return `o Desenhar apontou achado de correcao no contrato (${ultima.achadosDeCorrecao.join(', ')}) — o laco para ANTES do Provar e do Construir: reveja o plano com o corte que ele pediu ("hii plano <arquivo>", que reabre o Desenhar) ou, se o contrato fica como esta por decisao do humano, a fala dele ("${FORMATO_DE_ASSUMIR}") e "hii assumir --confirmo \"<a fala dele>\"" (fica no certificado). MOTOR_DESENHAR_SEGUE=1 sem essa fala nao vale.`;
}
export function achadosDoDesenho(texto) {
    return idsDeCorrecao({ verdict: 'CONDITIONAL', reason: String(texto ?? ''), criterio: '' });
}
export function passadasDoDesenhar(estado, projetistas) {
    return (estado?.agentes ?? []).filter(a => a.ok === true && (a.projetista === true || projetistas.has(String(a.especialista ?? '').toLowerCase())));
}
export function recusaDoTetoDoDesenhar(estado, spec, microtask, p) {
    if (spec?.papel !== 'projetista')
        return null;
    const max = maxDoDesenhar(p.env, estado);
    const feitas = passadasDoDesenhar(estado, p.projetistas);
    if (feitas.length < max)
        return null;
    const absoluto = maxAbsolutoDoDesenhar(p.env, estado);
    if (feitas.length >= absoluto)
        return `teto ABSOLUTO do Desenhar: ${feitas.length} passada(s) do ${spec.nome ?? spec.id} nesta execucao (maximo ${absoluto}, mesmo apontando correcao) — a passada seguinte nao sai. Decisao humana: assumir o contrato da ultima passada (a fala dele, "hii assumir --confirmo", e "hii feito ${microtask}") ou rever o plano (hii plano <arquivo>, aprovado por ele). ${DUAS_FALAS_NO_TETO}`;
    const ultima = feitas.at(-1);
    if (ultima?.achadosDeCorrecao?.length && passadaSemProgresso(feitas))
        return `sem progresso no Desenhar: a passada ${feitas.length} do ${spec.nome ?? spec.id} repetiu os achados da ${feitas.length - 1} (${ultima.achadosDeCorrecao.join(', ')}), sem nenhum novo nem resolvido — outra passada pagaria o mesmo veredito. Decisao humana: reveja o plano para resolver o que ele aponta (hii plano <arquivo>, aprovado por ele) ou assuma o contrato como esta ("hii assumir --confirmo", a fala dele e "hii feito ${microtask}").`;
    if (ultima?.achadosDeCorrecao?.length)
        return null;
    return `teto do Desenhar: ${feitas.length} passada(s) do ${spec.nome ?? spec.id} nesta execucao (MOTOR_DESENHAR_MAX=${max}), e a ultima NAO apontou achado de correcao no contrato — a passada seguinte nao sai. O contrato da ultima passada vale: feche a microtask com ele ("hii feito ${microtask}", dizendo qual passada vale), ou, se o plano mudou o bastante para pedir outro corte, suba MOTOR_DESENHAR_MAX e despache de novo.`;
}
export function avisoDoDesenharNoTeto(estado, projetistas, p) {
    if (!p.reabertos.length)
        return [];
    const feitas = passadasDoDesenhar(estado, projetistas);
    const absoluto = maxAbsolutoDoDesenhar(p.env ?? process.env, estado);
    const ultima = feitas.at(-1);
    if (feitas.length < absoluto || !ultima?.achadosDeCorrecao?.length)
        return [];
    const ids = p.reabertos.join(', ');
    const assumido = contratoAssumido(estado, projetistas);
    if (assumido)
        return [`Desenhar no teto absoluto (${feitas.length} passada(s), maximo ${absoluto}): esta revisao reabre ${ids}, e o humano ja assumiu o contrato da passada ${assumido.passada} — o despacho o fecha com ela, sem passada nova (E-259).`];
    return [
        `ATENCAO (E-259): o Desenhar ja esta no teto ABSOLUTO (${feitas.length} passada(s), maximo ${absoluto}) e esta revisao reabre ${ids} — a passada seguinte NAO sai, e a ultima ainda aponta ${ultima.achadosDeCorrecao.join(', ')}.`,
        '  aprovar a revisao nao basta. Peca ao humano as DUAS falas de uma vez, na mesma mensagem:',
        `    "${FORMATO_DA_APROVACAO_DA_REVISAO.replace('<n>', String(p.revisao)).replace('<h>', String(p.hash).slice(0, 12))}"`,
        `    "${FORMATO_DE_ASSUMIR}"`,
        `  e rode, com a fala dele: hii assumir --confirmo "${FORMATO_DE_ASSUMIR}" e hii rodar --confirmo "<a aprovacao>" — o despacho fecha o Desenhar com a passada assumida, sem passada nova.`,
        '  o motor nao assume por ele: sem o ASSUMO, o Desenhar fica aberto, e so o humano subindo MOTOR_DESENHAR_MAX o tira do teto.',
    ];
}
