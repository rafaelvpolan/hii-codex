const semAcento = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const chave = s => semAcento(s).toLowerCase().trim();
const MIN_MOTIVO = 10;
const MAX_MOTIVO = 400;
export function problemaDaDispensaDeFase(plano) {
    const d = plano?.dispensaDeFase;
    if (d === undefined)
        return null;
    if (!Array.isArray(d))
        return { campo: 'dispensaDeFase', mensagem: 'lista de { fase, motivo }' };
    const vistas = new Set();
    for (const [i, x] of d.entries()) {
        const onde = `dispensaDeFase.${i + 1}`;
        if (!x || typeof x !== 'object' || Array.isArray(x))
            return { campo: onde, mensagem: 'objeto { fase, motivo }' };
        if (typeof x.fase !== 'string' || !/^[a-z][a-z0-9_-]{1,30}$/i.test(x.fase.trim()))
            return { campo: `${onde}.fase`, mensagem: 'o id da fase da cadeia (ex.: "desenhar", "blindar")' };
        if (chave(x.fase) === 'construir')
            return { campo: `${onde}.fase`, mensagem: 'a fase construir nao se dispensa: e a que escreve o codigo' };
        if (typeof x.motivo !== 'string' || x.motivo.trim().length < MIN_MOTIVO || x.motivo.length > MAX_MOTIVO)
            return { campo: `${onde}.motivo`, mensagem: `por que a fase nao se aplica a este plano (${MIN_MOTIVO} a ${MAX_MOTIVO} caracteres); vai para o humano e para o certificado` };
        if (vistas.has(chave(x.fase)))
            return { campo: `${onde}.fase`, mensagem: 'fase repetida' };
        vistas.add(chave(x.fase));
    }
    return null;
}
export function dispensasDoPlano(plano) {
    const problema = problemaDaDispensaDeFase(plano);
    if (problema) throw new Error(`${problema.campo}: ${problema.mensagem}`);
    return Array.isArray(plano?.dispensaDeFase)
        ? plano.dispensaDeFase.filter(x => x && typeof x.fase === 'string' && typeof x.motivo === 'string').map(x => ({ fase: chave(x.fase), motivo: x.motivo.replace(/\s+/g, ' ').trim() }))
        : [];
}
export function semFasesDispensadas(aplicaveis, plano) {
    const fora = new Set(dispensasDoPlano(plano).map(d => d.fase));
    return fora.size ? aplicaveis.filter(a => !fora.has(chave(a.fase.id))) : [...aplicaveis];
}
export function linhasDaDispensa(plano) {
    const d = dispensasDoPlano(plano);
    if (!d.length)
        return [];
    return [
        '',
        `FASE(S) DA CADEIA DISPENSADA(S) PELO PLANO (${d.length}; o fechar nao as cobra — confira o motivo antes de aprovar; fica no certificado):`,
        ...d.map(x => `  · ${x.fase}: ${x.motivo}`),
    ];
}
