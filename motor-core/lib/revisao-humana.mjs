import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export function linhasDoArquivo(raiz, caminho) {
    try {
        const bruto = readFileSync(join(raiz, caminho));
        if (bruto.includes(0))
            return null;
        if (!bruto.length)
            return 0;
        const texto = bruto.toString('utf8');
        return texto.split('\n').length - (texto.endsWith('\n') ? 1 : 0);
    }
    catch {
        return null;
    }
}
export function blocoDeNaoRastreados(entradas) {
    if (!entradas.length)
        return '';
    const largura = Math.max(...entradas.map(e => e.caminho.length));
    const total = entradas.reduce((soma, e) => soma + (e.linhas ?? 0), 0);
    const opacos = entradas.filter(e => e.linhas === null).length;
    const linhas = entradas.map(e => ` ${e.caminho.padEnd(largura)} | ${e.linhas === null ? 'binario/ilegivel' : `${e.linhas} linha(s)`}`);
    return [
        `arquivos NOVOS, nao rastreados (${entradas.length}) — estao no diff acima, mas ainda fora do indice do git:`,
        ...linhas,
        ` ${entradas.length} arquivo(s) novo(s), ${total} linha(s)${opacos ? `; ${opacos} sem contagem` : ''}`,
    ].join('\n');
}
export function cortarDiff(patch, limite) {
    if (patch.length <= limite)
        return { texto: patch, cortado: false, fora: [], cobertura: 100 };
    const enviado = patch.slice(0, limite);
    const arquivoDe = bloco => (bloco.match(/^diff --git a\/.* b\/(.*)$/m) ?? [])[1];
    const blocos = patch.split(/(?=^diff --git )/m);
    const fora = [];
    let posicao = 0;
    for (const bloco of blocos) {
        const inicio = posicao;
        posicao += bloco.length;
        const nome = arquivoDe(bloco);
        if (!nome)
            continue;
        if (posicao > limite)
            fora.push(inicio >= limite ? nome : `${nome} (parcial)`);
    }
    const cobertura = Math.round((limite / patch.length) * 100);
    const aviso = `\n[DIFF CORTADO no teto de ${limite} caracteres — voce viu ${cobertura}% dele. ` +
        `Estes arquivos NAO vieram (ou vieram pela metade); leia-os no repositorio antes de julgar: ${fora.join(', ')}]`;
    return { texto: enviado + aviso, cortado: true, fora, cobertura };
}
