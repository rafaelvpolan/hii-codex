import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { escreverAtomico } from './evidencias.mjs';
import { comandoEscopado } from './pre-checagem.mjs';
export const ARQUIVO = 'criterios-derivados.json';
export function assinaturaDoCriterio(c) {
    const cmd = c.comando;
    const corpo = cmd ? [cmd.binario, ...cmd.argumentos, cmd.diretorio ?? '.'] : ['(sem comando)'];
    return createHash('sha256').update(JSON.stringify(corpo)).digest('hex').slice(0, 16);
}
const JEST_SO_SAIDA = new Set(['--silent', '--verbose', '--color', '--colors', '--no-color', '--no-colors']);
const ehJest = binario => /^(?:jest|(?:\.\/)?node_modules\/\.bin\/jest)$/.test(binario ?? '');
export function assinaturaDeCobertura(c) {
    const cmd = c.comando;
    if (!cmd)
        return assinaturaDoCriterio(c);
    let depoisDoSeparador = false;
    const argumentos = (cmd.argumentos ?? []).filter(a => {
        if (a === '--') { depoisDoSeparador = true; return true; }
        return depoisDoSeparador || !ehJest(cmd.binario) || !JEST_SO_SAIDA.has(a);
    });
    return assinaturaDoCriterio({ comando: { ...cmd, argumentos, diretorio: (cmd.diretorio ?? '.').replace(/^\.\/+/, '').replace(/\/+$/, '') || '.' } });
}
// Descreve o que está no plano; nenhuma categoria prova execução ou aprovação.
export function avaliarCoberturaDeTools(derivadas, doPlano) {
    if (!Array.isArray(derivadas) || !Array.isArray(doPlano)) throw new TypeError('listas de criterios obrigatorias');
    const comandoValido = c => typeof c?.comando?.binario === 'string' && !!c.comando.binario.trim() &&
        Array.isArray(c.comando.argumentos) && c.comando.argumentos.every(a => typeof a === 'string') &&
        (c.comando.diretorio === undefined || typeof c.comando.diretorio === 'string');
    const resultado = { planejadas: [], substituidas: [], faltando: [] };
    for (const derivada of derivadas) {
        if (!derivada?.obrigatorio) continue;
        const mesmoComando = comandoValido(derivada) && doPlano.find(c => c?.obrigatorio === true &&
            comandoValido(c) && assinaturaDeCobertura(derivada) === assinaturaDeCobertura(c));
        if (mesmoComando) {
            resultado.planejadas.push({ derivada, criterio: mesmoComando });
            continue;
        }
        const substituta = typeof derivada.id === 'string' && derivada.id && doPlano.find(c =>
            justificativaDeSubstituicao(c?.substituiu, derivada.id) &&
            (c.id === derivada.id || citaOId(c.substituiu, derivada.id)));
        if (substituta) {
            resultado.substituidas.push({ derivada, criterio: substituta, motivo: substituta.substituiu.trim() });
            continue;
        }
        resultado.faltando.push(derivada);
    }
    return resultado;
}
export function toolsSemCobertura(derivadas, doPlano) {
    return avaliarCoberturaDeTools(derivadas, doPlano).faltando;
}
export function documentoDeDerivados(criterios, areas, origem = 'diff') {
    return {
        versao: 1,
        instante: new Date().toISOString(),
        origem,
        areas: [...areas],
        obrigatorios: criterios.filter(c => c.obrigatorio).map(c => ({ id: c.id, assinatura: assinaturaDoCriterio(c), comando: c.comando ?? null })),
    };
}
export function gravarDerivados(dir, doc) {
    escreverAtomico(join(dir, ARQUIVO), JSON.stringify(doc, null, 2) + '\n');
    return doc;
}
export function salvarDerivados(dir, criterios, areas, origem = 'diff') {
    return gravarDerivados(dir, documentoDeDerivados(criterios, areas, origem));
}
export function derivadoProvisorio(d) {
    return !!d && (d.origem === 'sem-diff' || d.origem === 'previstos');
}
export function lerDerivados(dir) {
    const caminho = join(dir, ARQUIVO);
    if (!existsSync(caminho))
        return null;
    const doc = JSON.parse(readFileSync(caminho, 'utf8'));
    return doc.versao === 1 && Array.isArray(doc.obrigatorios) ? doc : null;
}
const TOKENS_DE_ESCOPO = new Set(['--passWithNoTests', '--findRelatedTests']);
export function ehEscopoDoDerivado(deComando, paraComando, previstos) {
    if (!deComando || !paraComando || !previstos?.length)
        return false;
    const norm = d => (d ?? '.').replace(/^\.\/+/, '').replace(/\/+$/, '') || '.';
    if (norm(deComando.diretorio) !== norm(paraComando.diretorio))
        return false;
    const dir = norm(deComando.diretorio) === '.' ? '' : norm(deComando.diretorio);
    const locais = new Set(previstos.filter(a => !dir || a.startsWith(`${dir}/`)).map(a => (dir ? a.slice(dir.length + 1) : a)));
    if (!locais.size)
        return false;
    const escopado = comandoEscopado({ ...deComando, diretorio: norm(deComando.diretorio) }, previstos);
    if (!escopado || escopado.binario !== paraComando.binario)
        return false;
    const resto = args => args.filter(a => !locais.has(a) && !TOKENS_DE_ESCOPO.has(a));
    const doPlano = paraComando.argumentos ?? [];
    const esperados = new Set(escopado.argumentos.filter(a => locais.has(a)));
    const declarados = new Set(doPlano.filter(a => locais.has(a)));
    if (!esperados.size || esperados.size !== declarados.size || [...esperados].some(a => !declarados.has(a)))
        return false;
    return JSON.stringify(resto(escopado.argumentos)) === JSON.stringify(resto(doPlano));
}
export function conferirDerivados(derivados, plano, opcoes = {}) {
    const faltando = [];
    const trocados = [];
    const substituidos = [];
    const escopados = [];
    if (!derivados)
        return { faltando: [{ id: 'referencia-de-criterios-ausente' }], trocados, substituidos, escopados };
    for (const d of derivados.obrigatorios) {
        const c = plano.criterios.find(x => x.id === d.id);
        const motivo = justificativaDeSubstituicao(c?.substituiu, d.id) ? c.substituiu.trim() : '';
        if (!c) {
            const quem = plano.criterios.find(x => justificativaDeSubstituicao(x?.substituiu, d.id) && citaOId(x.substituiu, d.id));
            if (quem) {
                substituidos.push({ id: d.id, motivo: quem.substituiu.trim(), de: d.comando, para: quem.comando ?? null, obrigatorio: quem.obrigatorio });
                continue;
            }
            faltando.push(d);
            continue;
        }
        const atual = assinaturaDoCriterio(c);
        if (atual === d.assinatura && c.obrigatorio)
            continue;
        if (motivo) {
            substituidos.push({ id: d.id, motivo, de: d.comando, para: c.comando ?? null, obrigatorio: c.obrigatorio });
            continue;
        }
        if (c.obrigatorio && ehEscopoDoDerivado(d.comando, c.comando, opcoes.previstos)) {
            escopados.push({ id: d.id, de: d.comando, para: c.comando });
            continue;
        }
        trocados.push({ id: d.id, de: d.comando, para: c.comando ?? null, obrigatorio: c.obrigatorio });
    }
    return { faltando, trocados, substituidos, escopados };
}
function justificativaDeSubstituicao(texto, id) {
    if (typeof texto !== 'string' || typeof id !== 'string' || !id) return false;
    const escapado = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const semId = texto.replace(new RegExp(`(^|[^\\w-])${escapado}(?=$|[^\\w-])`, 'g'), '$1');
    return /[\p{L}\p{N}]/u.test(semId);
}
function citaOId(texto, id) {
    return new RegExp(`(^|[^\\w-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w-])`).test(texto);
}
export function explicarDivergencia(r) {
    const linhas = [];
    for (const f of r.faltando)
        linhas.push(`  - "${f.id}" era obrigatorio derivado do repositorio e sumiu do plano`);
    for (const t of r.trocados) {
        const de = t.de ? `${t.de.binario} ${t.de.argumentos.join(' ')}` : '(sem comando)';
        const para = t.para ? `${t.para.binario} ${t.para.argumentos.join(' ')}` : '(sem comando)';
        linhas.push(`  - "${t.id}" mudou de \`${de}\` para \`${para}\`${t.obrigatorio ? '' : ' e deixou de ser obrigatorio'}`);
    }
    return [
        'o plano diverge da verificacao que o repositorio declara:',
        ...linhas,
        '',
        'Editar criterio e permitido; editar em silencio nao. Para assumir a troca, acrescente',
        'ao criterio no plano: "substituiu": "<por que este comando substitui o do repositorio>"',
        ...(r.faltando.length ? [`(o derivado que saiu do plano: o "substituiu" vai no criterio que o substitui, nomeando-o — ex.: "${r.faltando[0].id}: <por que>")`] : []),
        '— o motivo fica versionado na revisao e vai para o certificado.',
    ].join('\n');
}
