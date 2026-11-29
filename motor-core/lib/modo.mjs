const MAX_MICROTASKS_NO_LACO = 4;
export function estimarRodada(plano, p) {
    const projetistas = p.projetistas ?? new Set();
    const desenhos = plano.microtasks.filter(m => projetistas.has(String(m.agente ?? '').toLowerCase()) || /^desenhar\b/.test(String(m.id ?? ''))).length;
    return {
        despachos: plano.microtasks.length - desenhos,
        desenhos,
        passadasDoDesenhar: null,
        agentesEstimados: desenhos ? null : plano.microtasks.length + p.modelosDasLentes.length,
        agentes: { esperado: null, alto: null },
        rodada: { esperado: null, alto: null },
        motivo: 'custos de Codex nao medidos',
    };
}
export function linhaDaEstimativa(e) { return 'custo da rodada desconhecido: CLI Codex nao informa custo faturado nem teto por despacho'; }
export const FREIO_ABSOLUTO_PADRAO_USD = 50;
export function tetoDoLaco() {
    return Number(process.env.MOTOR_LACO_TETO_USD ?? FREIO_ABSOLUTO_PADRAO_USD);
}
function custoDoPerfil(perfil, modelo) { return null; }
export function custoDeDespacho(modelo) {
    return null;
}
export function custoDeLente(modelo) {
    return null;
}
export const LENTES_DA_ESTIMATIVA = Object.freeze(['qualidade', 'seguranca', 'arquitetura']);
export function decidirModoDeExecucao(ctx) {
    const { plano } = ctx;
    const obrigatorios = plano.criterios.filter(c => c.obrigatorio);
    const comProva = obrigatorios.filter(c => c.comando && !c.naoAplicavel);
    const semRunner = plano.criterios.filter(c => c.naoAplicavel);
    const sensivel = ctx.fases.includes('blindar');
    const regua = ctx.reguaTocada ?? [];
    const impedem = [];
    if (!comProva.length) {
        impedem.push(obrigatorios.length
            ? 'nenhum criterio obrigatorio tem comando que rode neste checkout — agente que escreve ficaria sem contra-prova'
            : 'o plano nao tem criterio obrigatorio: nada aprovaria a entrega');
    }
    const pedemHumano = [];
    if (plano.risco === 'high')
        pedemHumano.push('risco declarado high no plano');
    if (sensivel)
        pedemHumano.push('a fase Blindar se aplica: o diff toca superficie sensivel (auth, segredo, pagamento)');
    if (regua.length)
        pedemHumano.push(`o diff altera o arquivo que define a verificacao (${regua.join(', ')})`);
    if (plano.microtasks.length > MAX_MICROTASKS_NO_LACO)
        pedemHumano.push(`${plano.microtasks.length} microtasks: mais que o teto de ${MAX_MICROTASKS_NO_LACO} para o laco correr sem alguem olhando`);
    if (semRunner.length)
        pedemHumano.push(`criterio(s) sem runner neste checkout (${semRunner.map(c => c.id).join(', ')}): o laco pagaria voltas por ambiente, nao por defeito`);
    const lentes = sensivel || plano.risco === 'high' ? 3 : 1;
    const modelosDasLentes = lentes === 3 ? LENTES_DA_ESTIMATIVA.map((_, i) => ctx.modelosDasLentes?.[i] ?? ctx.modeloJuiz) : [ctx.modeloJuiz];
    const rodada = estimarRodada(plano, { modeloExecutor: ctx.modeloExecutor, modelosDasLentes, projetistas: ctx.projetistas });
    const estimativa = {
        despachos: plano.microtasks.length,
        lentes,
        usd: rodada.agentes.esperado,
        rodada,
        modeloExecutor: ctx.modeloExecutor,
        modeloJuiz: ctx.modeloJuiz,
        modelosDasLentes,
    };
    if (estimativa.usd === null)
        impedem.push('custo Codex desconhecido: nao e possivel verificar o limite monetario do ciclo');
    const teto = tetoDoLaco();
    if (!impedem.length && !pedemHumano.length && estimativa.usd > teto) {
        pedemHumano.push(`estimativa ~US$ ${estimativa.usd.toFixed(2)} passa do freio de seguranca (teto do laco, MOTOR_LACO_TETO_USD = US$ ${teto.toFixed(2)}): o laco pararia no meio por dinheiro`);
    }
    const modo = impedem.length ? 'manual' : pedemHumano.length ? 'harness' : 'laco';
    return {
        modo,
        lentes,
        estimativa,
        porque: modo === 'manual' ? [...impedem, ...pedemHumano] : modo === 'harness' ? pedemHumano : [
            `risco low, ${plano.microtasks.length} microtask(s), e ${comProva.length} criterio(s) obrigatorio(s) com comando que roda aqui`,
            'nenhuma superficie sensivel e nenhum arquivo de regua no diff',
        ],
        comando: modo === 'manual'
            ? 'hii proxima   (voce executa; o motor so guarda a prova)'
            : modo === 'harness'
                ? 'hii despachar (um agente por vez, voce decide entre eles)'
                : 'hii rodar --confirmo   (o laco corre sozinho ate certificar ou parar)',
        gate: lentes === 3 ? 'hii revisar   (tres lentes: qualidade, seguranca, arquitetura)' : 'hii zambot     (uma lente; "hii revisar" da as tres)',
    };
}
export function explicarModo(d) {
    const titulo = { laco: 'LACO — pode correr sozinho', harness: 'HARNESS — agente sim, laco nao', manual: 'MANUAL — sem agente' }[d.modo];
    return [
        `EXECUCAO RECOMENDADA: ${titulo}`,
        ...d.porque.map(p => `  · ${p}`),
        '',
        `  executar:   ${d.comando}`,
        `  gate:       ${d.gate}`,
        `  estimativa: ${typeof d.estimativa.usd === 'number' ? '~US$ ' + d.estimativa.usd.toFixed(2) : 'custo desconhecido'} (${d.estimativa.despachos} despacho(s) em ${d.estimativa.modeloExecutor} + ${d.estimativa.lentes} lente(s) em ${new Set(d.estimativa.modelosDasLentes ?? [d.estimativa.modeloJuiz]).size > 1 ? (d.estimativa.modelosDasLentes ?? []).join('/') : d.estimativa.modeloJuiz})`,
        ...(d.estimativa.rodada ? [`  ${linhaDaEstimativa(d.estimativa.rodada)}`] : []),
    ].filter(l => l !== '').join('\n');
}
