// A falha de import pode ser legítima em TDD, mas não prova comportamento.
export function alertasDoVermelho(registros) {
    if (registros == null) return [];
    if (!Array.isArray(registros)) throw new Error('registros do vermelho inválidos');
    const alertas = new Set();
    for (const r of registros) {
        if (!r || typeof r.microtask !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(r.microtask) || !Array.isArray(r.comandos) || !r.comandos.length)
            throw new Error('registro do vermelho inválido');
        if (r.comandos.some(c => typeof c?.vermelhoDeImport !== 'boolean'))
            alertas.add(`VERMELHO SEM CLASSIFICAÇÃO DE IMPORT (${r.microtask}): confira se os testes provam o comportamento, não apenas a existência de símbolos.`);
        else if (r.comandos.some(c => c.vermelhoDeImport))
            alertas.add(`VERMELHO DE IMPORT (${r.microtask}): confira se os testes provam o comportamento pedido, não apenas a existência de símbolos.`);
    }
    return [...alertas].sort();
}
