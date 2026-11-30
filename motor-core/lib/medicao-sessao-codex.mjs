// Mede apenas uma tentativa identificada no estado do motor; não descobre filhos.
import { lerExecucao } from './estado.mjs';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { medirSessaoDescoberta } from '../../lib/sessoes-codex.mjs';
import { estimarEquivalenteApi } from '../../lib/custos.mjs';

export function medirSessaoDaTentativa({ raiz, id, tentativaId, diretorio }) {
    if (typeof tentativaId !== 'string' || !tentativaId) throw new Error('identificador da tentativa obrigatório');
    const { estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!assinaturaDoPlanoVigente({ raiz, id })) throw new Error('medição exige plano assinado vigente');
    const tentativas = (estado.checkpoint?.tentativas ?? []).filter(t => t?.id === tentativaId);
    if (tentativas.length !== 1) throw new Error('tentativa ausente ou ambígua');
    const t = tentativas[0];
    if (t.planoHash !== estado.planoHash || typeof t.checkoutDespacho !== 'string') throw new Error('tentativa sem vínculo de plano ou checkout');
    if (diretorio && typeof t.sessionId !== 'string') throw new Error('tentativa sem sessão para busca no disco');
    const resultado = diretorio ? medirSessaoDescoberta({ diretorio, sessao:t.sessionId, checkout:t.checkoutDespacho, checkoutEncerrado:true }) : medirUsoDoCheckpoint(t);
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({ raiz, id })) throw new Error('estado ou plano mudou durante a medição');
    return { execucao:id, tentativa:tentativaId, ...resultado, autoriaVerificada:false, incluiSessoesFilhas:false };
}

// `codex exec --ephemeral` não grava transcript; o uso do evento JSONL do
// processo é a fonte disponível. Campos ausentes permanecem desconhecidos.
export function medirUsoDoCheckpoint(t) {
    const u = t?.usage, campos = ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens'];
    const valido = v => Number.isSafeInteger(v) && v >= 0;
    if (!u || typeof u !== 'object' || Array.isArray(u) || !valido(u.input_tokens) || !valido(u.cached_input_tokens) || !valido(u.output_tokens) || u.cached_input_tokens > u.input_tokens || (u.cache_write_input_tokens !== undefined && !valido(u.cache_write_input_tokens)))
        return { sessao:t?.sessionId ?? null, usoPorModelo:null, custoEquivalenteApi:null, fonteUso:'checkpoint-adaptador', erros:['uso ausente ou inválido'] };
    const modelo = typeof t.modeloSolicitado === 'string' && t.modeloSolicitado.trim() ? t.modeloSolicitado : null;
    const uso = Object.fromEntries(campos.map(k => [k,valido(u[k]) ? String(u[k]) : null]));
    const custo = modelo ? estimarEquivalenteApi(u,modelo) : null;
    return { sessao:t.sessionId ?? null, usoPorModelo:[{modelo, ...uso}], custoEquivalenteApi:custo, fonteUso:'checkpoint-adaptador', modeloVerificado:false, erros:custo ? [] : ['modelo ou tarifa ou dados suficientes não disponíveis'] };
}

// Consolida apenas tentativas registradas; chamadas sem checkpoint, condutora,
// gate e filhos não entram. Duplicidade ou parcela desconhecida invalida total.
export function resumirMedicoesDeTentativas(medicoes, problemas = []) {
    if (!Array.isArray(medicoes) || !Array.isArray(problemas)) throw new Error('medições inválidas');
    const erros = [...problemas], sessoes = new Set(), grupos = new Map(), custos = [];
    if (!medicoes.length) erros.push('nenhuma tentativa medida');
    for (const m of medicoes) {
        if (typeof m?.sessao !== 'string' || !m.sessao || sessoes.has(m.sessao)) { erros.push('sessão ausente ou duplicada'); continue; }
        sessoes.add(m.sessao);
        if (!Array.isArray(m.usoPorModelo) || !m.usoPorModelo.length) { erros.push('tokens incompletos'); continue; }
        for (const u of m.usoPorModelo) {
            const campos = ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens'];
            if (!(u?.modelo === null || typeof u?.modelo === 'string' && u.modelo) || campos.some(k => u[k] !== null && (typeof u[k] !== 'string' || !/^(?:0|[1-9]\d*)$/.test(u[k])))) { erros.push('tokens inválidos'); continue; }
            if (!grupos.has(u.modelo)) grupos.set(u.modelo, Object.fromEntries(campos.map(k => [k,0n])));
            const g = grupos.get(u.modelo); for (const k of campos) g[k] = g[k] === null || u[k] === null ? null : g[k] + BigInt(u[k]);
        }
        custos.push(m.usoPorModelo.length === 1 && m.custoEquivalenteApi?.modelo === m.usoPorModelo[0].modelo ? m.custoEquivalenteApi : null);
    }
    const usoPorModelo = erros.length ? null : [...grupos.entries()].sort(([a],[b]) => String(a ?? '').localeCompare(String(b ?? ''))).map(([modelo,g]) => ({modelo,...Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v === null ? null : String(v)]))}));
    const completos = !erros.length && custos.length === medicoes.length && custos.every(c => c?.tipo === 'equivalente_api_padrao' && typeof c.modelo === 'string' && typeof c.fonte === 'string' && typeof c.tarifaObservadaEm === 'string' && typeof c.valorUsd === 'string' && /^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(c.valorUsd));
    let valor = 0n;
    if (completos) for (const c of custos) { const [inteiro, frac=''] = c.valorUsd.split('.'); valor += BigInt(inteiro)*100000000n + BigInt(frac.padEnd(8,'0') || '0'); }
    const inteiro = valor/100000000n, frac = String(valor%100000000n).padStart(8,'0').replace(/0+$/,'');
    return { completoTentativasRegistradas:!erros.length, usoPorModelo, equivalenteApi:completos ? {valorUsd:frac ? `${inteiro}.${frac}` : `${inteiro}`, componentes:custos} : null, problemas:erros };
}

// Diários são parciais e locais: preservam resultados conhecidos sem inventar
// consumo para chamadas interrompidas, arquivos malformados ou sessões ausentes.
export function resumirDiariosDoGate(diarios) {
    if (!Array.isArray(diarios)) throw new Error('diários inválidos');
    const problemas = [], medicoes = [], conhecidos = [];
    let iniciados = 0;
    for (const diario of diarios) {
        let pendente = null, processoRegistrado = false;
        if (typeof diario?.nome !== 'string' || typeof diario?.conteudo !== 'string' || !diario.conteudo) {
            problemas.push(`${diario?.nome ?? 'diário'}: vazio ou inválido`); continue;
        }
        if (!diario.conteudo.endsWith('\n')) problemas.push(`${diario.nome}: linha final incompleta`);
        const linhas = diario.conteudo.split('\n');
        linhas.pop(); // última posição é vazia ou um fragmento não verificável
        for (const linha of linhas) {
            let e;
            try { e = JSON.parse(linha); } catch { problemas.push(`${diario.nome}: linha inválida`); pendente = null; continue; }
            if (e?.evento === 'inicio' && typeof e.unidade === 'string' && e.unidade && !pendente) {
                pendente = e.unidade; processoRegistrado = false; iniciados++; continue;
            }
            if (e?.evento === 'processo' && pendente && e.unidade === pendente && !processoRegistrado && Number.isSafeInteger(e.pid) && e.pid > 0) { processoRegistrado = true; continue; }
            if (e?.evento !== 'fim' || !pendente || e.unidade !== pendente || typeof e.okDespacho !== 'boolean') {
                problemas.push(`${diario.nome}: sequência inválida`); pendente = null; continue;
            }
            pendente = null;
            const m = medirUsoDoCheckpoint({ sessionId:e.sessionId, modeloSolicitado:e.modeloSolicitado, usage:e.uso });
            if (m.usoPorModelo) conhecidos.push(m.usoPorModelo[0]);
            else problemas.push(`${diario.nome}: uso ausente ou inválido em ${e.unidade}`);
            medicoes.push(m);
        }
        if (pendente) problemas.push(`${diario.nome}: despacho ${pendente} sem fim`);
    }
    const campos = ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens'];
    const parcial = conhecidos.length ? Object.fromEntries(campos.map(k => [k, conhecidos.some(u => u[k] === null) ? null : conhecidos.reduce((n,u)=>n+BigInt(u[k]),0n).toString()])) : null;
    const resumo = diarios.length ? resumirMedicoesDeTentativas(medicoes, problemas) : null;
    return { diarios:diarios.length, despachosIniciados:iniciados, despachosComUso:conhecidos.length,
        tokensConhecidos:parcial, somaEventosNaoDeduplicada:true, completo:diarios.length > 0 && resumo.completoTentativasRegistradas,
        usoPorModelo:resumo?.usoPorModelo ?? null, equivalenteApi:resumo?.equivalenteApi ?? null,
        problemas:resumo?.problemas ?? [], incluiCondutora:false, incluiSessoesFilhas:false, fonte:'diarios-locais-gate' };
}

function lerDiariosDoGate(dir) {
    const nomes = () => readdirSync(dir).filter(n => /^gate-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.jsonl$/.test(n)).sort();
    const lista = nomes();
    const diarios = lista.map(nome => {
        const caminho = join(dir,nome), stat = lstatSync(caminho);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 10_000_000) throw new Error(`diário de gate inválido: ${nome}`);
        return { nome, conteudo:readFileSync(caminho,'utf8') };
    });
    if (JSON.stringify(lista) !== JSON.stringify(nomes()) || diarios.some(d => readFileSync(join(dir,d.nome),'utf8') !== d.conteudo))
        throw new Error('diários do gate mudaram durante a medição');
    return resumirDiariosDoGate(diarios);
}

// O desenho antecede a assinatura e é informado separadamente das microtasks e do gate.
export function resumirDesenhosDeContratos(tentativas = []) {
    if (!Array.isArray(tentativas)) throw new Error('tentativas de desenho inválidas');
    const medicoes=[], problemas=[], conhecidos=[];
    for (const t of tentativas) {
        if (!t || typeof t.id !== 'string' || !t.id) { problemas.push('desenho sem identificador'); continue; }
        const m=medirUsoDoCheckpoint(t);medicoes.push(m);
        if (m.usoPorModelo) conhecidos.push(m.usoPorModelo[0]);
        else problemas.push(`desenho ${t.id}: uso ausente ou inválido`);
        if (['executando','interrompida'].includes(t.estado)) problemas.push(`desenho ${t.id}: execução incompleta`);
    }
    const campos=['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens'];
    const tokensConhecidos=conhecidos.length ? Object.fromEntries(campos.map(k=>[k,conhecidos.some(u=>u[k]===null)?null:conhecidos.reduce((n,u)=>n+BigInt(u[k]),0n).toString()])) : null;
    const resumo=tentativas.length ? resumirMedicoesDeTentativas(medicoes,problemas) : null;
    return {tentativas:tentativas.length,comUso:conhecidos.length,tokensConhecidos,somaEventosNaoDeduplicada:true,
        completo:!!resumo?.completoTentativasRegistradas,usoPorModelo:resumo?.usoPorModelo??null,equivalenteApi:resumo?.equivalenteApi??null,
        problemas:resumo?.problemas??[],fonte:'checkpoint-desenho',incluiSessoesFilhas:false};
}

export function medirTentativasRegistradas({ raiz, id, diretorio }) {
    const { dir, estado } = lerExecucao(raiz, id), antes = JSON.stringify(estado);
    if (!assinaturaDoPlanoVigente({ raiz, id })) throw new Error('medição exige plano assinado vigente');
    const tentativas = estado.checkpoint?.tentativas;
    if (!Array.isArray(tentativas)) throw new Error('checkpoint sem tentativas verificáveis');
    const medicoes = [], problemas = [];
    for (const t of tentativas) {
        if (typeof t?.id !== 'string' || !t.id) { problemas.push('tentativa sem identificador'); continue; }
        try { medicoes.push(medirSessaoDaTentativa({raiz,id,tentativaId:t.id,diretorio})); }
        catch (e) { problemas.push(`tentativa ${t.id}: ${e.message}`); }
    }
    const gate = lerDiariosDoGate(dir);
    const desenhosContratos = resumirDesenhosDeContratos(estado.desenhosContratos ?? []);
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || !assinaturaDoPlanoVigente({raiz,id})) throw new Error('estado ou plano mudou durante a medição');
    return {gate, desenhosContratos, execucao:id, tentativasRegistradas:tentativas.length, tentativasMedidas:medicoes.length, fonteUso:diretorio ? 'transcript' : 'checkpoint-adaptador', modelosVerificados:false, ...resumirMedicoesDeTentativas(medicoes,problemas), incluiCondutora:false, incluiSessoesFilhas:false, incluiFalhasNaoRegistradas:false};
}
