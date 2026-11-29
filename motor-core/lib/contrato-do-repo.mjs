import { existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { escreverAtomico } from './evidencias.mjs';
import { createHash } from 'node:crypto';
import { join, relative, resolve } from 'node:path';
import { RAIZ_MOTOR } from './estado.mjs';
export function arquivoDeRegras(raiz = '') {
    const local = raiz ? join(raiz, '.motor', 'contrato.json') : '';
    if (local && existsSync(local))
        return local;
    return process.env.MOTOR_CONTRATO_FILE || join(RAIZ_MOTOR, 'config', 'contrato.json');
}
export function arquivoInstalado() {
    return process.env.MOTOR_CONTRATO_FILE || join(RAIZ_MOTOR, 'config', 'contrato.json');
}
export function arquivoLocal(raiz) {
    return join(raiz, '.motor', 'contrato.json');
}
export function lerRegras(raiz = '') {
    const local = raiz && existsSync(arquivoLocal(raiz)) ? JSON.parse(readFileSync(arquivoLocal(raiz), 'utf8')) : null;
    const instalado = existsSync(arquivoInstalado()) ? JSON.parse(readFileSync(arquivoInstalado(), 'utf8')) : { regras: [{ id: 'agents-raiz', quando: 'sempre', arquivo: 'AGENTS.md', integral: true, somenteDentro: true }] };
    if (!local)
        return { tetoDeCaracteres: Number(instalado.tetoDeCaracteres) || 12000, regras: instalado.regras ?? [] };
    const herdar = local.herdar !== false;
    return {
        tetoDeCaracteres: Number(local.tetoDeCaracteres) || Number(instalado.tetoDeCaracteres) || 12000,
        regras: [...(local.regras ?? []), ...(herdar ? instalado.regras ?? [] : [])],
    };
}
export function secoesDoDocumento(texto) {
    const linhas = texto.split(/\r?\n/);
    const secoes = [];
    let atual = null;
    for (const linha of linhas) {
        const cabecalho = linha.match(/^(#{1,3})\s+(.+)$/);
        if (cabecalho) {
            atual = { titulo: cabecalho[2].trim(), corpo: [] };
            secoes.push(atual);
            continue;
        }
        atual?.corpo.push(linha);
    }
    return secoes.filter(s => s.corpo.some(l => l.trim())).map(s => ({ titulo: s.titulo, texto: `## ${s.titulo}\n${s.corpo.join('\n').trim()}` }));
}
export function contratoParaOsArquivos(raiz, arquivos) {
    const { tetoDeCaracteres, regras } = lerRegras(raiz);
    const escolhidas = [];
    const citadas = [];
    const jaVistas = new Set();
    for (const regra of regras) {
        const vale = regra.quando === 'sempre' || arquivos.some(a => new RegExp(regra.quando, 'i').test(a));
        if (!vale)
            continue;
        const doc = resolve(raiz, regra.arquivo);
        if (!existsSync(doc))
            continue;
        let secoes;
        try {
            const real = realpathSync(doc);
            if (regra.somenteDentro) {
                const rel = relative(realpathSync(raiz), real);
                if (rel === '..' || rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || resolve(realpathSync(raiz), rel) !== real) continue;
            }
            const conteudo = readFileSync(real, 'utf8');
            secoes = regra.integral ? [{ titulo: 'documento completo', texto: conteudo.trim() }].filter(s => s.texto) : secoesDoDocumento(conteudo);
        }
        catch {
            continue;
        }
        for (const alvo of regra.integral ? ['^documento completo$'] : regra.secoes ?? []) {
            const rx = new RegExp(alvo);
            for (const s of secoes) {
                if (!rx.test(s.titulo))
                    continue;
                const chave = `${regra.arquivo}#${s.titulo}`;
                if (jaVistas.has(chave))
                    continue;
                jaVistas.add(chave);
                escolhidas.push(s.texto);
                citadas.push(`${regra.arquivo} § ${s.titulo}`);
            }
        }
    }
    if (!escolhidas.length)
        return { texto: '', citadas: [], truncado: false };
    const dentro = [];
    const fora = [];
    let orcamento = tetoDeCaracteres;
    for (const [i, bloco] of escolhidas.entries()) {
        if (bloco.length <= orcamento) {
            dentro.push(bloco);
            orcamento -= bloco.length + 2;
            continue;
        }
        if (orcamento > 600) {
            dentro.push(`${bloco.slice(0, orcamento)}\n[...secao cortada no teto do payload]`);
            orcamento = 0;
            continue;
        }
        fora.push(citadas[i]);
    }
    const rodape = fora.length ? `\n\n[secoes que nao couberam no payload, leia no repo: ${fora.join('; ')}]` : '';
    return {
        texto: `CONTRATO VINCULANTE DESTE REPOSITORIO (so as secoes que esta mudanca toca):\n\n${dentro.join('\n\n')}${rodape}`,
        citadas,
        truncado: fora.length > 0 || orcamento === 0,
    };
}
export function associarContrato(raiz, caminhos, opcoes = {}) {
    const atual = existsSync(arquivoLocal(raiz)) ? JSON.parse(readFileSync(arquivoLocal(raiz), 'utf8')) : { versao: 1, herdar: true, regras: [] };
    const novas = [];
    for (const bruto of caminhos) {
        const doc = resolve(raiz, bruto);
        if (!existsSync(doc))
            throw new Error(`documento de contrato nao existe: ${bruto}`);
        const secoes = secoesDoDocumento(readFileSync(realpathSync(doc), 'utf8'));
        if (!secoes.length)
            throw new Error(`${bruto} nao tem secao nenhuma (titulo com #, ## ou ###) — o motor injeta por secao, nao o arquivo inteiro`);
        const dentroDoRepo = !relative(raiz, doc).startsWith('..');
        novas.push({
            id: [
                bruto.replace(/[^A-Za-z0-9_-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 34) || 'contrato',
                opcoes.quando ? createHash('sha256').update(opcoes.quando).digest('hex').slice(0, 6) : '',
            ].filter(Boolean).join('-'),
            quando: opcoes.quando ?? 'sempre',
            arquivo: dentroDoRepo ? relative(raiz, doc) : doc,
            secoes: [...(opcoes.secoes ?? ['.'])],
            _secoesEncontradas: secoes.map(x => x.titulo),
        });
    }
    const semRepetidas = atual.regras.filter(r => !novas.some(n => n.id === r.id));
    const doc = { ...atual, versao: 1, herdar: opcoes.substituir ? false : atual.herdar !== false, regras: [...novas, ...semRepetidas] };
    mkdirSync(join(raiz, '.motor'), { recursive: true });
    escreverAtomico(arquivoLocal(raiz), JSON.stringify(doc, null, 2) + '\n');
    return { arquivo: arquivoLocal(raiz), novas, herdar: doc.herdar };
}
