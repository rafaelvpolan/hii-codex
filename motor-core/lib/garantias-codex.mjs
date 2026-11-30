// Protege o conteúdo dos testes apontados como garantias da base.
import { garantiasDaBase } from './risco.mjs';
import { comoMudou } from './vermelho.mjs';
import { runGit } from './git.mjs';

export async function conferirGarantiasPreservadas(raiz, plano, base, arvore) {
    const arquivos = [...new Set(garantiasDaBase(plano).map(g => g.arquivo))];
    if (!arquivos.length) return { conferido: false, ok: true, alterados: [] };
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(base ?? '')) || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(arvore ?? '')))
        return { conferido: true, ok: false, alterados: ['base ou árvore imutável ausente'] };
    const entrada = async (tree, arquivo) => {
        const r = await runGit(raiz, ['ls-tree', '-z', tree, '--', `:(literal)${arquivo}`]);
        const linhas = r.stdout.split('\0').filter(Boolean);
        const m = linhas[0]?.match(/^(100644|100755) blob ([a-f0-9]{40}(?:[a-f0-9]{24})?)\t([\s\S]+)$/);
        return !r.err && linhas.length === 1 && m && m[3] === arquivo ? { modo: m[1], blob: m[2] } : null;
    };
    const alterados = [];
    for (const arquivo of arquivos) {
        const anterior = await entrada(base, arquivo), atual = await entrada(arvore, arquivo);
        if (!anterior || !atual) { alterados.push(`garantia da base ausente ou não regular: ${arquivo}`); continue; }
        if (anterior.modo !== atual.modo || (anterior.blob !== atual.blob && await comoMudou(raiz, arquivo, anterior.blob, atual.blob) !== 'formatacao'))
            alterados.push(`teste da garantia da base foi alterado: ${arquivo}`);
    }
    return { conferido: true, ok: !alterados.length, alterados };
}
