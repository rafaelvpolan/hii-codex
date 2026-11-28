import { vizinhosDe } from './grafo-do-diff.mjs';
export function maxDeLotes() {
    const n = Number(process.env.MOTOR_GATE_LOTES_MAX);
    return Number.isInteger(n) && n > 0 ? n : 4;
}
function caminhoDoBloco(bloco) {
    const mais = bloco.match(/^\+\+\+ b\/(.+)$/m)?.[1];
    if (mais)
        return mais;
    const menos = bloco.match(/^--- a\/(.+)$/m)?.[1];
    if (menos)
        return menos;
    return bloco.match(/^diff --git a\/.+ b\/(.+)$/m)?.[1] ?? '?';
}
export function blocosDoPatch(patch) {
    return String(patch ?? '').split(/(?=^diff --git )/m).filter(b => b.startsWith('diff --git ')).map(texto => ({ caminho: caminhoDoBloco(texto), texto }));
}
function loteCortado(b, limite) {
    const marca = `\n[ARQUIVO CORTADO no teto de ${limite} caracteres: ${b.caminho} — o resto dele nao veio neste pedido; leia-o no repositorio]\n`;
    return { arquivos: [b.caminho], patch: b.texto.slice(0, Math.max(0, limite - marca.length)) + marca, parciais: [b.caminho] };
}
function lotesPorOrdem(blocos, limite, ehTeste) {
    const ordem = [...blocos.filter(b => !ehTeste(b.caminho)), ...blocos.filter(b => ehTeste(b.caminho))];
    const lotes = [];
    let atual = null;
    for (const b of ordem) {
        if (b.texto.length > limite) {
            lotes.push(loteCortado(b, limite));
            atual = null;
            continue;
        }
        if (!atual || atual.patch.length + b.texto.length > limite) {
            atual = { arquivos: [], patch: '', parciais: [] };
            lotes.push(atual);
        }
        atual.arquivos.push(b.caminho);
        atual.patch += b.texto;
    }
    return lotes;
}
function lotesPorDependencia(blocos, opcoes) {
    const { limite, ehTeste } = opcoes;
    const viz = vizinhosDe(opcoes.arestas);
    const ligado = (a, b) => !!viz.get(a)?.has(b);
    const pos = new Map(blocos.map((b, i) => [b.caminho, i]));
    const producao = blocos.filter(b => !ehTeste(b.caminho));
    const cabem = new Map(producao.filter(b => b.texto.length <= limite).map(b => [b.caminho, b]));
    const visto = new Set();
    const componentes = [];
    for (const b of cabem.values()) {
        if (visto.has(b.caminho))
            continue;
        const comp = [];
        const fila = [b.caminho];
        visto.add(b.caminho);
        while (fila.length) {
            const c = fila.shift();
            comp.push(cabem.get(c));
            for (const n of viz.get(c) ?? [])
                if (cabem.has(n) && !visto.has(n)) {
                    visto.add(n);
                    fila.push(n);
                }
        }
        comp.sort((x, y) => pos.get(x.caminho) - pos.get(y.caminho));
        componentes.push(comp);
    }
    const unidades = [];
    for (const comp of componentes) {
        if (comp.reduce((n, b) => n + b.texto.length, 0) <= limite) {
            unidades.push(comp);
            continue;
        }
        const resto = [...comp];
        while (resto.length) {
            const parte = [resto.shift()];
            let tamanho = parte[0].texto.length;
            for (;;) {
                let melhor = -1;
                let pontos = 0;
                for (const [i, b] of resto.entries()) {
                    if (tamanho + b.texto.length > limite)
                        continue;
                    const p = parte.filter(x => ligado(b.caminho, x.caminho)).length;
                    if (p > pontos) {
                        melhor = i;
                        pontos = p;
                    }
                }
                if (melhor < 0)
                    break;
                tamanho += resto[melhor].texto.length;
                parte.push(...resto.splice(melhor, 1));
            }
            unidades.push(parte);
        }
    }
    const itens = [
        ...unidades.map(u => ({ pos: Math.min(...u.map(b => pos.get(b.caminho))), unidade: u })),
        ...producao.filter(b => b.texto.length > limite).map(b => ({ pos: pos.get(b.caminho), cortado: b })),
    ].sort((a, b) => a.pos - b.pos);
    const lotes = [];
    const abertos = [];
    const caber = (lote, n) => lote.patch.length + n <= limite;
    for (const item of itens) {
        if (item.cortado) {
            lotes.push(loteCortado(item.cortado, limite));
            continue;
        }
        const tamanho = item.unidade.reduce((n, b) => n + b.texto.length, 0);
        let lote = abertos.find(l => caber(l, tamanho));
        if (!lote) {
            lote = { arquivos: [], patch: '', parciais: [] };
            lotes.push(lote);
            abertos.push(lote);
        }
        for (const b of item.unidade) {
            lote.arquivos.push(b.caminho);
            lote.patch += b.texto;
        }
    }
    for (const t of blocos.filter(b => ehTeste(b.caminho))) {
        if (t.texto.length > limite) {
            lotes.push(loteCortado(t, limite));
            continue;
        }
        const comEspaco = abertos.filter(l => caber(l, t.texto.length));
        const porLigacao = comEspaco
            .map(l => ({ l, n: l.arquivos.filter(a => ligado(t.caminho, a)).length }))
            .filter(x => x.n > 0)
            .sort((a, b) => b.n - a.n)[0]?.l;
        let lote = porLigacao ?? comEspaco[0];
        if (!lote) {
            lote = { arquivos: [], patch: '', parciais: [] };
            lotes.push(lote);
            abertos.push(lote);
        }
        lote.arquivos.push(t.caminho);
        lote.patch += t.texto;
    }
    return lotes;
}
export function lotesDoDiff(blocos, opcoes) {
    const { limite, maxLotes, ehTeste } = opcoes;
    const lotes = opcoes.arestas?.length ? lotesPorDependencia(blocos, { limite, ehTeste, arestas: opcoes.arestas }) : lotesPorOrdem(blocos, limite, ehTeste);
    const vistos = lotes.slice(0, maxLotes);
    const naoVistos = lotes.slice(maxLotes).flatMap(l => l.arquivos);
    const parciais = vistos.flatMap(l => l.parciais);
    return {
        lotes: vistos,
        naoVistos,
        parciais,
        producaoNaoVista: [...naoVistos, ...parciais].filter(c => !ehTeste(c)),
    };
}
const GRAVIDADE = { APPROVED: 0, CONDITIONAL: 1, BLOCKED: 2 };
export function piorVeredito(vereditos) {
    if (!Array.isArray(vereditos) || vereditos.length === 0) throw new Error('nenhum veredito para consolidar');
    const valores = vereditos.map(v => String(v?.verdict ?? '').trim().toUpperCase());
    if (valores.includes('BLOCKED')) return 'BLOCKED';
    if (valores.some(v => !Object.hasOwn(GRAVIDADE, v))) throw new Error('veredito invalido na consolidacao');
    return valores.includes('CONDITIONAL') ? 'CONDITIONAL' : 'APPROVED';
}
export function aplicarCobertura(veredito, cobertura = {}) {
    const fora = [...(cobertura.naoVistos ?? []), ...(cobertura.parciais ?? []).map(c => `${c} (parcial)`)];
    if (!fora.length)
        return veredito;
    const producao = cobertura.producaoNaoVista ?? fora;
    return {
        ...veredito,
        coberturaIncompleta: producao.length > 0,
        verdict: producao.length && veredito.verdict === 'APPROVED' ? 'CONDITIONAL' : veredito.verdict,
        reason: `${veredito.reason} · arquivos nao vistos pelo gate${producao.length ? ` (de producao: ${producao.join(', ')} — por isso, no maximo CONDITIONAL)` : ''}: ${fora.join(', ')}`,
    };
}
const semColcheteDeClasse = texto => String(texto ?? '').replace(/\[\s*(c[-_][^\]\s]{1,40})\s*\]/g, '$1');
const aprovado = v => String(v?.verdict ?? '').trim().toUpperCase() === 'APPROVED';
export function consolidarLotes(vereditos, cobertura = {}) {
    const varios = vereditos.length > 1;
    const ids = [...new Set(vereditos.flatMap(v => String(v.criterio ?? '').split(/[,;\s]+/).filter(Boolean)))];
    const razaoDe = v => aprovado(v) ? semColcheteDeClasse(v.reason) : String(v.reason ?? '');
    const junto = {
        verdict: piorVeredito(vereditos),
        reason: varios ? vereditos.map((v, i) => `[${v.rotulo ?? `lote ${i + 1}`}] ${razaoDe(v)}`).join(' · ') : razaoDe(vereditos[0] ?? {}),
        criterio: ids.join(', '),
        questions: vereditos.flatMap(v => v.questions ?? []).slice(0, 3),
    };
    return aplicarCobertura(junto, cobertura);
}
