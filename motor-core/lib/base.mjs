import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { dirDoRepo } from './estado.mjs';
const TETO_DO_PAYLOAD = 3000;
const CONFIGS_DE_REVIEW = ['.codefox.yaml', '.codefox.yml', 'codefox.yaml', '.coderabbit.yaml', '.coderabbit.yml'];
const CHAVES = ['global_rules', 'never_comment', 'path_instructions'];
export function arquivoDaBase(raiz) {
    return join(dirDoRepo(raiz), 'base.jsonl');
}
export function registrar(raiz, registro) {
    const arquivo = arquivoDaBase(raiz);
    mkdirSync(dirname(arquivo), { recursive: true });
    // O separador inicial isola o novo registro de uma última linha interrompida.
    appendFileSync(arquivo, '\n' + JSON.stringify({ quando: new Date().toISOString(), ...registro }) + '\n', { mode: 0o600 });
}
function lerBaseDetalhada(raiz) {
    const arquivo = arquivoDaBase(raiz);
    if (!existsSync(arquivo)) return { registros: [], ignorados: 0 };
    const registros = [];
    let ignorados = 0;
    for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
        if (!linha.trim()) continue;
        try {
            const registro = JSON.parse(linha);
            if (!registro || typeof registro !== 'object' || Array.isArray(registro) ||
                (registro.tipo === 'achado' && (typeof registro.criterio !== 'string' || typeof registro.reason !== 'string' ||
                (registro.arquivos !== undefined && (!Array.isArray(registro.arquivos) || !registro.arquivos.every(a => typeof a === 'string'))) ||
                (registro.origem !== undefined && typeof registro.origem !== 'string'))) ||
                (registro.tipo === 'nota' && (typeof registro.chave !== 'string' || typeof registro.texto !== 'string'))) {
                ignorados++;
                continue;
            }
            registros.push(registro);
        } catch { ignorados++; }
    }
    return { registros, ignorados };
}
export function lerBase(raiz) {
    return lerBaseDetalhada(raiz).registros;
}
export function casaCaminho(padrao, arquivo) {
    const escapado = String(padrao).replace(/[.+^${}()|[\]\\]/g, '\\$&');
    const corpo = escapado
        .replace(/\*\*\//g, '\u0000')
        .replace(/\*\*/g, '\u0001')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]')
        .replace(/\u0000/g, '(?:.*/)?')
        .replace(/\u0001/g, '.*');
    return new RegExp(`^${corpo}$`).test(String(arquivo));
}
function blocoDaChave(linhas, inicio) {
    const recuo = linhas[inicio].search(/\S/);
    const corpo = [];
    for (let i = inicio + 1; i < linhas.length; i++) {
        const linha = linhas[i];
        if (!linha.trim()) {
            corpo.push('');
            continue;
        }
        if (linha.search(/\S/) <= recuo)
            break;
        corpo.push(linha);
    }
    return corpo;
}
function semAspas(texto) {
    const limpo = String(texto).trim().replace(/\s+#.*$/, '');
    const m = limpo.match(/^(['"])([\s\S]*)\1$/);
    return (m ? m[2] : limpo).trim();
}
function itensDaLista(corpo) {
    return corpo.map(l => l.match(/^\s*-\s+(.*)$/)).filter(Boolean).map(m => semAspas(m[1])).filter(Boolean);
}
function instrucoesPorCaminho(corpo) {
    const regras = [];
    let atual = null;
    let dentroDoBloco = false;
    let recuoDoBloco = 0;
    for (const linha of corpo) {
        const abre = linha.match(/^\s*-\s+path:\s*(.+)$/);
        if (abre) {
            atual = { padrao: semAspas(abre[1]), instrucoes: [] };
            regras.push(atual);
            dentroDoBloco = false;
            continue;
        }
        if (!atual)
            continue;
        if (/^\s*instructions:\s*[|>]/.test(linha)) {
            dentroDoBloco = true;
            recuoDoBloco = 0;
            continue;
        }
        const umaLinha = linha.match(/^\s*instructions:\s*(.+)$/);
        if (umaLinha) {
            atual.instrucoes.push(semAspas(umaLinha[1]));
            continue;
        }
        if (dentroDoBloco && linha.trim()) {
            if (!recuoDoBloco)
                recuoDoBloco = linha.search(/\S/);
            if (linha.search(/\S/) < recuoDoBloco) {
                dentroDoBloco = false;
                continue;
            }
            atual.instrucoes.push(linha.trim().replace(/^-\s*/, ''));
        }
    }
    return regras.filter(r => r.padrao && r.instrucoes.length);
}
export function regrasDeclaradas(raiz) {
    for (const nome of CONFIGS_DE_REVIEW) {
        const arquivo = join(raiz, nome);
        if (!existsSync(arquivo))
            continue;
        let texto;
        try {
            texto = readFileSync(arquivo, 'utf8');
        }
        catch {
            return { arquivo: nome, globais: [], porCaminho: [], nuncaComentar: [], motivo: 'config de review presente e ilegivel' };
        }
        const linhas = texto.split(/\r?\n/);
        const achadas = {};
        const naoLidas = new Set();
        for (const [i, linha] of linhas.entries()) {
            const declaracao = linha.match(/^\s*(global_rules|never_comment|path_instructions):\s*(.*?)\s*$/);
            if (declaracao && declaracao[2] && !declaracao[2].startsWith('#')) naoLidas.add(declaracao[1]);
            const chave = linha.match(/^\s*([a-z_]+):\s*$/);
            if (chave && CHAVES.includes(chave[1]) && !achadas[chave[1]])
                achadas[chave[1]] = blocoDaChave(linhas, i);
        }
        const lido = CHAVES.filter(c => achadas[c]);
        return {
            arquivo: nome,
            globais: itensDaLista(achadas.global_rules ?? []),
            nuncaComentar: itensDaLista(achadas.never_comment ?? []),
            porCaminho: instrucoesPorCaminho(achadas.path_instructions ?? []),
            motivo: naoLidas.size ? `config de review contém chaves em formato não lido: ${[...naoLidas].join(', ')}` : lido.length ? '' : 'config de review presente, mas sem global_rules, never_comment nem path_instructions',
        };
    }
    return { arquivo: '', globais: [], porCaminho: [], nuncaComentar: [], motivo: 'o repositorio nao declara config de review' };
}
export function regrasParaOsArquivos(raiz, arquivos) {
    const declaradas = regrasDeclaradas(raiz);
    const porCaminho = declaradas.porCaminho.filter(r => arquivos.some(a => casaCaminho(r.padrao, a)));
    return { ...declaradas, porCaminho };
}
export function ingerirVeredito(raiz, v) {
    const verdict = String(v.verdict || '').toUpperCase();
    if (verdict !== 'BLOCKED' && verdict !== 'CONDITIONAL')
        return null;
    const reason = String(v.reason || '').replace(/\s+/g, ' ').trim();
    if (!reason)
        return null;
    const registro = {
        tipo: 'achado',
        origem: v.origem,
        execucao: v.execucao ?? '',
        verdict,
        criterio: String(v.criterio || '').trim() || 'sem-criterio',
        reason: reason.slice(0, 400),
        arquivos: [...new Set(v.arquivos ?? [])].slice(0, 20),
    };
    registrar(raiz, registro);
    return registro;
}
export function achadosRecorrentes(raiz, arquivos = []) {
    const dirs = new Set(arquivos.map(a => a.split('/').slice(0, -1).join('/')).filter(Boolean));
    const porCriterio = new Map();
    for (const r of lerBase(raiz)) {
        if (r.tipo !== 'achado')
            continue;
        for (const criterio of String(r.criterio).split(/[,;]\s*/).filter(Boolean)) {
            if (!porCriterio.has(criterio))
                porCriterio.set(criterio, { criterio, vezes: 0, exemplos: [], origens: new Set(), perto: false });
            const g = porCriterio.get(criterio);
            g.vezes++;
            g.origens.add(r.origem);
            if (g.exemplos.length < 2 && !g.exemplos.includes(r.reason))
                g.exemplos.push(r.reason);
            if (!g.perto && (r.arquivos ?? []).some(a => arquivos.includes(a) || dirs.has(a.split('/').slice(0, -1).join('/'))))
                g.perto = true;
        }
    }
    return [...porCriterio.values()]
        .map(g => ({ ...g, origens: [...g.origens] }))
        .sort((a, b) => (b.perto - a.perto) || (b.vezes - a.vezes) || a.criterio.localeCompare(b.criterio));
}
export function baseParaOPayload(raiz, arquivos) {
    const regras = regrasParaOsArquivos(raiz, arquivos);
    const achados = achadosRecorrentes(raiz, arquivos).filter(a => a.vezes > 1).slice(0, 5);
    const { ignorados } = lerBaseDetalhada(raiz);
    const avisos = [];
    if (regras.arquivo && regras.motivo) avisos.push(`${regras.arquivo}: ${regras.motivo}`);
    if (ignorados) avisos.push(`${ignorados} registro(s) inválido(s) ignorado(s) na base`);
    const partes = [];
    if (avisos.length) partes.push(`AVISO: BASE INCOMPLETA — ${avisos.join('; ')}. Não presuma ausência de regras ou achados.`);
    if (regras.globais.length)
        partes.push(`REGRAS QUE ESTE REPOSITORIO DECLARA (${regras.arquivo}):\n${regras.globais.map(r => `- ${r}`).join('\n')}`);
    for (const r of regras.porCaminho)
        partes.push(`REGRAS PARA ${r.padrao}:\n${r.instrucoes.map(i => `- ${i}`).join('\n')}`);
    if (achados.length) {
        partes.push(`O QUE MAIS REPROVOU NESTE REPOSITORIO (medido nas execucoes anteriores, nao suposto):\n${achados.map(a => `- ${a.criterio} (${a.vezes}x): ${a.exemplos[0]}`).join('\n')}`);
    }
    if (!partes.length)
        return { texto: '', citadas: 0, truncado: false, avisos };
    let texto = partes.join('\n\n');
    const truncado = texto.length > TETO_DO_PAYLOAD;
    if (truncado)
        texto = texto.slice(0, TETO_DO_PAYLOAD) + '\n[cortado no teto da base]';
    return { texto, citadas: partes.length - (avisos.length ? 1 : 0), truncado, avisos };
}
export function relatarBase(raiz, arquivos = []) {
    const declaradas = regrasDeclaradas(raiz);
    const achados = achadosRecorrentes(raiz, arquivos);
    const { registros, ignorados } = lerBaseDetalhada(raiz);
    const notas = registros.filter(r => r.tipo === 'nota');
    const linhas = [
        `base do repositorio — ${arquivoDaBase(raiz)}`,
        ...(ignorados ? [`AVISO: ${ignorados} registro(s) inválido(s) ignorado(s); confira a base antes de tirar conclusões.`] : []),
        '',
        'DECLARADO PELO REPOSITORIO:',
        declaradas.arquivo
            ? `  ${declaradas.arquivo}: ${declaradas.globais.length} regra(s) global(is), ${declaradas.porCaminho.length} por caminho, ${declaradas.nuncaComentar.length} de "nunca comentar"${declaradas.motivo ? ` — ${declaradas.motivo}` : ''}`
            : `  ${declaradas.motivo} (a base segue valendo com o que o motor aprendeu)`,
        ...declaradas.globais.slice(0, 8).map(r => `    · ${r}`),
        '',
        `APRENDIDO PELO MOTOR (${registros.filter(r => r.tipo === 'achado').length} achado(s) de ${new Set(registros.map(r => r.execucao).filter(Boolean)).size} execucao(oes)):`,
        ...(achados.length
            ? achados.slice(0, 10).map(a => `  ${String(a.vezes).padStart(3)}x ${a.criterio.padEnd(24)} ${a.origens.join(', ')}\n       ${a.exemplos[0]?.slice(0, 140) ?? ''}`)
            : ['  nenhum achado registrado; a ingestão automática do gate ainda não está integrada.']),
        ...(notas.length ? ['', `NOTAS ESCRITAS A MAO (${notas.length}):`, ...notas.slice(-10).map(n => `  ${n.chave}: ${n.texto}`)] : []),
    ];
    return linhas.join('\n');
}
