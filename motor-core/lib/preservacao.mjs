import { createHash } from 'node:crypto';
import { ondasEstritas } from './contrato.mjs';
const ordenado = l => [...(l ?? [])].map(String).sort();
export function partesDaMicrotask(m, plano, projetista = false) {
    const criterios = ordenado(m.criterios).map(id => (plano.criterios ?? []).find(c => c.id === id) ?? { id, ausente: true });
    const leitura = m.escopo === 'read-only';
    return {
        id: m.id,
        titulo: m.titulo ?? '',
        agente: m.agente ?? '',
        escopo: m.escopo ?? 'escreve',
        banco: m.banco === true,
        instrucao: m.instrucao ?? '',
        arquivos: ordenado(m.arquivos),
        dependeDe: ordenado(m.dependeDe),
        criterios: criterios.map(c => ({ id: c.id, descricao: c.descricao, obrigatorio: c.obrigatorio, ...(leitura || projetista ? {} : { comando: c.comando ?? null }) })),
        contexto: leitura && !projetista ? null : {
            corridas: plano.corridas ?? null, garantias: plano.garantias ?? null, semGarantias: plano.semGarantias ?? null, semCorridas: plano.semCorridas ?? null,
            contratos: contratosSemValores(plano.contratos), semContratos: plano.semContratos ?? null, requisitos: plano.requisitos ?? null, decisoesDoDono: plano.decisoesDoDono ?? null,
        },
        plano: projetista ? (plano.microtasks ?? []).filter(x => x.id !== m.id).map(x => ({ id: x.id, titulo: x.titulo ?? '', arquivos: ordenado(x.arquivos), instrucao: x.instrucao })) : null,
    };
}
function contratosSemValores(contratos) {
    if (!Array.isArray(contratos))
        return contratos ?? null;
    return contratos.map(c => (c && Array.isArray(c.campos) ? { ...c, campos: c.campos.map(f => (f && typeof f === 'object' ? Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'valores')) : f)) } : c));
}
function valoresDosContratos(plano) {
    return (Array.isArray(plano?.contratos) ? plano.contratos : []).map(c => (c?.campos ?? []).map(f => f?.valores ?? null));
}
export const hashDasPartes = partes => createHash('sha256').update(JSON.stringify(partes)).digest('hex').slice(0, 12);
export function partesQueMudaram(antes, depois) {
    return Object.keys(depois).filter(k => JSON.stringify(antes[k]) !== JSON.stringify(depois[k]));
}
const caminho = c => String(c ?? '').replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^(?:\.\/)+/, '');
const dentroDe = (a, b) => a === b || a.startsWith(b.endsWith('/') ? b : `${b}/`);
export function caminhosQueMudaram(antes, depois) {
    const a = Array.isArray(antes) && antes.length ? antes.map(caminho) : null;
    const d = Array.isArray(depois) && depois.length ? depois.map(caminho) : null;
    if (!a && !d)
        return [];
    if (!a || !d)
        return [''];
    return [...a.filter(x => !d.includes(x)), ...d.filter(x => !a.includes(x))];
}
export function alcancadosPelaEntrega(previstos, mudados) {
    return previstos.filter(p => mudados.some(m => m === '' || dentroDe(p, m) || dentroDe(m, p)));
}
export async function decidirPreservacao(p) {
    const preservadas = [];
    const refeitas = [];
    const ok = new Set();
    const feitas = new Set(p.feitas);
    const daEntrega = caminhosQueMudaram(p.entregaAntes, p.entregaDepois);
    const valoresMudaram = JSON.stringify(valoresDosContratos(p.anterior)) !== JSON.stringify(valoresDosContratos(p.novo));
    const notas = [];
    let valoresConferem = null;
    const ordem = ondasEstritas(p.novo.microtasks).flat();
    for (const m of ordem) {
        if (!feitas.has(m.id))
            continue;
        const refaz = motivo => { refeitas.push({ id: m.id, motivo }); };
        const antes = (p.anterior.microtasks ?? []).find(x => x.id === m.id);
        if (!antes) {
            refaz('microtask nova nesta revisao');
            continue;
        }
        const parteAntes = partesDaMicrotask(antes, p.anterior, p.ehProjetista(antes));
        const parteDepois = partesDaMicrotask(m, p.novo, p.ehProjetista(m));
        const mudou = partesQueMudaram(parteAntes, parteDepois);
        if (mudou.length) {
            refaz(`mudou: ${mudou.join(', ')}`);
            continue;
        }
        if (valoresMudaram && (m.escopo !== 'read-only' || p.ehProjetista(m))) {
            valoresConferem ??= (await p.valoresConferem?.()) === true;
            if (!valoresConferem) {
                refaz('mudou: valores dos contratos (o codigo entregue nao traz os valores novos, ou a conferencia nao rodou)');
                continue;
            }
        }
        const refeitaDaQueDepende = (m.dependeDe ?? []).find(d => !ok.has(d));
        if (refeitaDaQueDepende) {
            refaz(`depende de ${refeitaDaQueDepende}, que nao atravessa`);
            continue;
        }
        const previstos = (m.arquivos ?? []).map(caminho).filter(Boolean);
        if (!previstos.length) {
            refaz('sem write set declarado: nao da para provar que os arquivos dela seguem iguais');
            continue;
        }
        const leitura = m.escopo === 'read-only' || p.ehProjetista(m);
        const alcancados = leitura ? [] : alcancadosPelaEntrega(previstos, daEntrega);
        if (alcancados.length) {
            refaz(`a entrega declarada mudou num caminho que ela escreve: ${alcancados.slice(0, 5).join(', ')}`);
            continue;
        }
        const tentativa = [...(p.tentativas ?? [])].reverse().find(t => t.microtask === m.id);
        if (tentativa && tentativa.estado !== 'concluida') {
            refaz('a tentativa mais recente nao esta concluida: ' + String(tentativa.estado ?? 'estado ausente'));
            continue;
        }
        if (!tentativa?.arvoreDoFecho || !tentativa.fingerprint) {
            refaz('sem o estado de quando fechou (arvore e fingerprint do fecho)');
            continue;
        }
        const obstaculo = p.semObstaculo?.(m) ?? '';
        if (obstaculo) {
            refaz(obstaculo);
            continue;
        }
        const mudados = await p.mudouDesde(tentativa.arvoreDoFecho);
        if (mudados === null) {
            refaz('nao consegui comparar a arvore de agora com a do fecho');
            continue;
        }
        const tocados = mudados.map(caminho).filter(a => previstos.some(x => a === x || a.startsWith(x.endsWith('/') ? x : `${x}/`)));
        if (tocados.length) {
            refaz(`os arquivos dela mudaram desde o fecho: ${tocados.slice(0, 5).join(', ')}`);
            continue;
        }
        ok.add(m.id);
        preservadas.push({ id: m.id, hash: hashDasPartes(parteDepois), arvoreDoFecho: tentativa.arvoreDoFecho });
    }
    if (valoresMudaram && valoresConferem && preservadas.length)
        notas.push('so mudaram os valores dos contratos (contratos[].campos[].valores) e o codigo entregue ja traz os valores novos: as microtasks atravessam (E-271)');
    return { preservadas, refeitas, notas };
}
