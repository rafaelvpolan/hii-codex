import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { escreverAtomico } from './evidencias.mjs';
export function vereditoNoTexto(texto) {
    const t = String(texto ?? '');
    const objetos = [];
    let profundidade = 0;
    let inicio = -1;
    let emString = false;
    let escapado = false;
    for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (emString) {
            if (escapado)
                escapado = false;
            else if (c === '\\')
                escapado = true;
            else if (c === '"')
                emString = false;
            continue;
        }
        if (c === '"') {
            emString = true;
            continue;
        }
        if (c === '{') {
            if (profundidade === 0)
                inicio = i;
            profundidade++;
            continue;
        }
        if (c === '}') {
            profundidade--;
            if (profundidade === 0 && inicio >= 0) {
                objetos.push(t.slice(inicio, i + 1));
                inicio = -1;
            }
            if (profundidade < 0)
                profundidade = 0;
        }
    }
    for (const bruto of objetos.reverse()) {
        try {
            const j = JSON.parse(bruto);
            if (j && typeof j === 'object' && 'verdict' in j)
                return j;
        }
        catch { }
    }
    return null;
}
export function vereditoDoAgente(r) {
    const e = r?.estruturado;
    if (e && typeof e === 'object' && !Array.isArray(e) && 'verdict' in e)
        return { cru: e, fonte: 'structured_output' };
    const cru = vereditoNoTexto(r?.texto);
    return cru ? { cru, fonte: 'texto' } : { cru: null, fonte: '' };
}
function validarRotulo(valor) {
    if (typeof valor !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.@-]{0,199}$/.test(valor))
        throw new Error('identificador de lente invalido');
}
function pastaDasLentes(dir) {
    const pasta = join(dir, 'lentes');
    if (existsSync(pasta) && lstatSync(pasta).isSymbolicLink())
        throw new Error('pasta de lentes nao pode ser symlink');
    return pasta;
}
function arquivoDaLente(dir, rotulo, lente) {
    validarRotulo(rotulo);
    validarRotulo(lente);
    return join(pastaDasLentes(dir), `${rotulo}-${lente}.json`);
}
export function motivoSemVeredito(texto) {
    return /"verdict"\s*:/.test(String(texto ?? ''))
        ? 'resposta ilegivel (JSON invalido)'
        : 'respondeu sem o JSON do veredito';
}
export function gravarVeredictoDaLente(p) {
    validarRotulo(p.rotulo);
    validarRotulo(p.lente);
    mkdirSync(pastaDasLentes(p.dir), { recursive: true });
    const doc = {
        versao: 1,
        lente: p.lente,
        instante: new Date().toISOString(),
        ok: p.r.ok === true && !!p.veredito,
        motivo: p.veredito ? '' : p.motivo || (p.r.ok ? motivoSemVeredito(p.r.texto) : p.r.motivo || (p.r.timeout ? 'timeout' : `exit=${p.r.exitCode}`)),
        veredito: p.veredito ?? null,
        fonte: p.veredito ? p.fonte || 'texto' : '',
        custoUsd: typeof p.r.custoUsd === 'number' ? p.r.custoUsd : null,
        ms: p.r.ms ?? 0,
        turnos: p.r.turnos ?? 0,
        ferramentas: p.r.ferramentas ?? 0,
        log: p.r.log ?? '',
    };
    escreverAtomico(arquivoDaLente(p.dir, p.rotulo, p.lente), JSON.stringify(doc, null, 2) + '\n');
    return doc;
}
export function lentesGravadas(dir, rotulo) {
    validarRotulo(rotulo);
    const pasta = pastaDasLentes(dir);
    if (!existsSync(pasta))
        return [];
    return readdirSync(pasta)
        .filter(n => n.startsWith(`${rotulo}-`) && n.endsWith('.json'))
        .flatMap(n => { try {
        return [JSON.parse(readFileSync(join(pasta, n), 'utf8'))];
    }
    catch {
        return [];
    } })
        .sort((a, b) => a.lente.localeCompare(b.lente));
}
