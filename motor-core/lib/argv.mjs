export const FLAGS_POR_COMANDO = Object.freeze({
    abrir: ['--sobre'],
    modo: ['--arquivos', '--json'],
    esqueleto: ['--arquivos', '--escopo'],
    despachar: ['--onda', '--confirmo', '--plano-json', '--ingerir', '--run', '--detalhe'],
    rodar: ['--confirmo', '--detalhe', '--so-execucao', '--so-registrar'],
    feito: ['--detalhe'],
    lente: ['--plano-json', '--ingerir', '--run'],
    evidencias: ['--detalhe'],
    fechar: ['--detalhe'],
    estado: ['--detalhe'],
    reconciliar: ['--confirmo', '--aceitar-correcao'],
    reparar: ['--arquivo', '--emendar'],
    contrato: ['--quando', '--substituir'],
    base: ['--payload'],
    humano: ['--confirmo', '--assinar'],
    assumir: ['--confirmo'],
    zambot: ['--prompt', '--detalhe', '--plano-json', '--ingerir', '--run'],
    revisar: ['--pr', '--plano-json', '--ingerir', '--run', '--detalhe'],
    'review-pr': ['--executar'],
    vermelho: ['--refazer'],
});
export const FLAGS_COM_VALOR = Object.freeze(['--arquivos', '--escopo', '--sobre', '--quando', '--pr', '--ingerir', '--aceitar-correcao', '--arquivo', '--run', '--emendar']);
const AJUDA = new Set(['-h', '--help']);
export function validarArgumentos(comando, resto) {
    if (resto.some(a => AJUDA.has(a)))
        return { ajuda: true };
    const aceitas = FLAGS_POR_COMANDO[comando ?? ''] ?? [];
    for (let i = 0; i < resto.length; i++) {
        const a = String(resto[i]);
        if (!a.startsWith('--'))
            continue;
        if (!aceitas.includes(a)) {
            const lista = aceitas.length ? aceitas.join(', ') : 'nenhuma';
            throw new Error(`flag desconhecida para "${comando}": ${a} (aceitas: ${lista}) — nada foi executado`);
        }
        if (FLAGS_COM_VALOR.includes(a)) {
            const valor = resto[i + 1];
            if (valor === undefined || String(valor).startsWith('--'))
                throw new Error(`${a} exige um valor — nada foi executado`);
            i++;
        }
    }
    return { ajuda: false };
}
