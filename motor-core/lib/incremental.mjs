import { arquivosEntreArvores } from './evidencias.mjs';
import { blobsNaArvore } from './vermelho.mjs';
export const revisaoCompleta = (env = process.env) => env.MOTOR_REVISAO_COMPLETA === '1';
export const LENTES_DE_SUPERFICIE = Object.freeze(['seguranca', 'dados']);
const nomeDe = c => String(c ?? '').split('/').pop().toLowerCase();
export function lotesDaRodadaConvergente(lotes, p) {
    const todos = { julgar: [...lotes], pulados: [], tocadosPeloReparo: lotes.length };
    if (lotes.length <= 1)
        return { ...todos, motivo: 'um lote so' };
    const doReparo = new Set(p.arquivosDoReparo ?? []);
    const tocaOReparo = l => l.arquivos.some(a => doReparo.has(a));
    const tocados = lotes.filter(tocaOReparo);
    if (!tocados.length)
        return { ...todos, tocadosPeloReparo: 0, motivo: 'o reparo nao tocou arquivo de lote nenhum' };
    const abertos = p.abertos ?? [];
    if (abertos.some(a => !(a.arquivos ?? []).length))
        return { ...todos, tocadosPeloReparo: tocados.length, motivo: 'ha achado aberto sem arquivo citado' };
    const dosAbertos = new Set(abertos.flatMap(a => (a.arquivos ?? []).map(nomeDe)));
    const guardaAberto = l => l.arquivos.some(a => dosAbertos.has(nomeDe(a)));
    const julgar = lotes.filter(l => tocaOReparo(l) || guardaAberto(l));
    return { julgar, pulados: lotes.filter(l => !julgar.includes(l)), tocadosPeloReparo: tocados.length, motivo: '' };
}
export function lentesDaRodadaConvergente(lentes, p) {
  const anteriores = p?.anterior?.porLente
  const evidenciaCompleta = Array.isArray(anteriores) && lentes.every(l => { const registros = anteriores.filter(a => a?.lente === l.id); return registros.length === 1 && ['APPROVED', 'CONDITIONAL', 'BLOCKED'].includes(registros[0].verdict) })
  if (!evidenciaCompleta) return { lentes: [...lentes], puladas: [], porque: Object.fromEntries(lentes.map(l => [l.id, 'sem evidência anterior completa'])) }
    const base = id => String(id ?? '').split('@')[0];
    const dosAbertos = new Set((p.abertos ?? []).map(a => base(a.lente)));
    const bloquearam = new Set((p.anterior?.porLente ?? []).filter(l => l.verdict === 'BLOCKED').map(l => base(l.lente)));
    const porque = {};
    for (const l of lentes) {
        if (l.criterio)
            porque[l.id] = 'lente de correcao';
        else if (dosAbertos.has(l.id))
            porque[l.id] = 'achado aberto dela na rodada anterior';
        else if (bloquearam.has(l.id))
            porque[l.id] = 'bloqueou a rodada anterior';
        else if (LENTES_DE_SUPERFICIE.includes(l.id) && l.quando && (p.arquivosDoReparo ?? []).some(a => new RegExp(l.quando, 'i').test(a)))
            porque[l.id] = 'o reparo toca a superficie dela';
    }
    return { lentes: lentes.filter(l => porque[l.id]), puladas: lentes.filter(l => !porque[l.id]).map(l => l.id), porque };
}
export async function vistosPelaLenteDaMicrotask(raiz, estado, p) {
    const saida = new Map();
    const regs = Object.values(estado?.lentesDaMicrotask ?? {}).filter(l => l.estado === 'aprovada' && l.arvoreAntes && l.historico?.at(-1)?.arvore);
    if (!regs.length || !p.caminhos.length)
        return saida;
    const agora = await blobsNaArvore(raiz, p.arvore, [...p.caminhos]);
    const naBase = await blobsNaArvore(raiz, p.base, [...p.caminhos]);
    for (const reg of regs) {
        const aprovada = reg.historico.at(-1).arvore;
        const julgados = await arquivosEntreArvores(raiz, reg.arvoreAntes, aprovada);
        if (!julgados)
            continue;
        const recorte = reg.arquivos?.length ? a => reg.arquivos.some(x => a === x || a.startsWith(x.endsWith('/') ? x : `${x}/`)) : () => true;
        const candidatos = p.caminhos.filter(c => !saida.has(c) && julgados.includes(c) && recorte(c));
        if (!candidatos.length)
            continue;
        const naLente = await blobsNaArvore(raiz, aprovada, candidatos);
        const antes = await blobsNaArvore(raiz, reg.arvoreAntes, candidatos);
        for (const c of candidatos) {
            if (!agora[c] || agora[c] !== naLente[c])
                continue;
            if ((antes[c] ?? '') !== (naBase[c] ?? ''))
                continue;
            saida.set(c, reg.microtask);
        }
    }
    return saida;
}
export function linhaDoIncremental(inc) {
    const partes = [];
    if (inc.lotesPulados?.length)
        partes.push(`lote(s) ${inc.lotesPulados.map(l => l.indice).join(', ')} de ${inc.totalDeLotes} NAO julgado(s) de novo (o reparo nao os tocou: ${inc.lotesPulados.flatMap(l => l.arquivos).slice(0, 8).join(', ')})`);
    if (inc.lentesPuladas?.length)
        partes.push(`lente(s) fora desta rodada: ${inc.lentesPuladas.join(', ')}`);
    if (inc.excluidos?.length)
        partes.push(`fora dos lotes por lente de microtask aprovada (mesmo blob): ${inc.excluidos.map(e => `${e.arquivo} (${e.microtask}${e.seguranca ? '; a lente de seguranca ainda o julga' : ''})`).join(', ')}`);
    if (inc.totalDeLotes > 1 || inc.excluidos?.length)
        partes.push(inc.conjunto ? 'passada do conjunto: rodou' : 'passada do conjunto: NAO rodou (o reparo tocou um lote so)');
    return partes.join('; ');
}
