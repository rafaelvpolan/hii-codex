// Registro de rascunho: valida contrato, não aprova plano nem autoriza despacho.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, openSync, closeSync, fstatSync, readSync, constants } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { validarPlano } from './contrato.mjs';
import { faltasDasTabelas, garantiasDaBase, temTesteChamado, textosDoPlanejador } from './risco.mjs';
import { lerCadeia, contextoDaCadeia, fasesAplicaveis, candidatasDaFase } from './cadeia.mjs';
import { semFasesDispensadas } from './dispensa-de-fase.mjs';
import { origemComparavel, gatilhoDeContrato, faltasDosContratos } from './contratos.mjs';
import { avisosDosRequisitos } from './requisitos.mjs';
import { toolsParaArquivos } from './tools-obrigatorias-codex.mjs';
import { provadorDaCadeia, provadoresAncestrais, ehCriterioDeTeste } from './vermelho.mjs';
import { lerElenco } from './despacho.mjs';
import { conferirFontesDasDecisoes } from './decisoes-do-dono.mjs';
import { runGit } from './git.mjs';
import { assinarAval, assinaturaConfere, lerChave } from './chave-humana.mjs';
import { escreverAtomico, fingerprintDoTrabalho, arvoreDoTrabalho } from './evidencias.mjs';
import { contextoDosContratosGate } from './gate-codex.mjs';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, proximaRevisao, salvarExecucao, salvarPlano, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';

function lerFonteSegura(raiz, caminho) {
    try {
        const base = realpathSync(raiz), alvo = realpathSync(resolve(base, caminho)), rel = relative(base, alvo);
        if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith('../') || rel.startsWith('..\\')) return null;
        return readFileSync(alvo, 'utf8');
    } catch { return null; }
}
async function conferirGarantiasNaBase(raiz, estado, plano) {
    const faltas = [], base = estado.baseRef;
    if (typeof base !== 'string' || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(base)) return ['base Git não verificável para garantias'];
    for (const g of garantiasDaBase(plano)) {
        const item = await runGit(raiz, ['ls-tree', '-z', base, '--', `:(literal)${g.arquivo}`]);
        const entradas = item.stdout.split('\0').filter(Boolean);
        const partes = entradas[0]?.match(/^(100644|100755) blob ([a-f0-9]{40}(?:[a-f0-9]{24})?)\t([\s\S]*)$/);
        if (item.err || entradas.length !== 1 || !partes || partes[3] !== g.arquivo) { faltas.push(`garantias[${g.indice}]: teste ${g.arquivo} não é arquivo regular na base`); continue; }
        const conteudo = await runGit(raiz, ['cat-file', 'blob', partes[2]]);
        if (conteudo.err || !temTesteChamado(conteudo.stdout, g.teste)) faltas.push(`garantias[${g.indice}]: teste "${g.teste}" não encontrado na base`);
    }
    return faltas;
}
function consumidorExterno(a) { return typeof a === 'string' && !a.startsWith('ref:') && (isAbsolute(a) || a.split(/[/\\]/)[0] === '..'); }
function referenciasDeclaradas(plano) {
    return [...new Set((plano.contratos ?? []).flatMap(c => c.arquivos ?? []).filter(a => typeof a === 'string' && (a.startsWith('ref:') || consumidorExterno(a))))];
}
function referenciasFixadasValidas(plano, fixadas) {
    const declaradas = referenciasDeclaradas(plano);
    return Array.isArray(fixadas) && fixadas.length === declaradas.length && fixadas.every((f,i) => {
        if (!f || f.declarado !== declaradas[i]) return false;
        if (!consumidorExterno(f.declarado)) return typeof f.commit === 'string' && /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(f.commit);
        return f.tipo === 'checkout' && typeof f.texto === 'string' && Buffer.byteLength(f.texto) <= 65536 && !/[\0\ufffd]/.test(f.texto) &&
            typeof f.origemHash === 'string' && /^[a-f0-9]{64}$/.test(f.origemHash) && f.hash === createHash('sha256').update(f.texto).digest('hex');
    });
}
// Lê somente o descritor aberto e comprova seu caminho físico via procfs.
async function fotografarConsumidorExterno(raiz, declarado) {
    if (process.platform !== 'linux' || !Number.isInteger(constants.O_NOFOLLOW)) throw new Error('fotografia externa exige Linux com O_NOFOLLOW e procfs');
    const caminho=resolve(raiz,declarado), pasta=dirname(caminho);
    const topoGit=await runGit(pasta,['rev-parse','--show-toplevel']);
    if(topoGit.err || !topoGit.stdout.trim()) throw new Error('consumidor externo não pertence a um checkout Git');
    const topo=realpathSync(topoGit.stdout.trim());
    const origemAqui=await runGit(raiz,['remote','get-url','origin']), origemFora=await runGit(topo,['remote','get-url','origin']);
    const origem=origemComparavel(origemFora.stdout);
    if(origemAqui.err || origemFora.err || !origem || origem!==origemComparavel(origemAqui.stdout)) throw new Error('consumidor externo pertence a outro repositorio ou não tem origin');
    let fd;
    try {
        try { fd=openSync(caminho,constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); }
        catch {throw new Error('consumidor externo deve ser arquivo regular de até 65536 bytes');}
        const inicial=fstatSync(fd), alvo=realpathSync(`/proc/self/fd/${fd}`), rel=relative(topo,alvo);
        if(!inicial.isFile() || inicial.size>65536 || !rel || isAbsolute(rel) || rel==='..' || rel.startsWith('../') || rel.startsWith('..\\'))
            throw new Error('consumidor externo deve ser arquivo regular de até 65536 bytes dentro do checkout');
        const arquivo=lstatSync(caminho);
        if(!arquivo.isFile() || arquivo.isSymbolicLink() || arquivo.dev!==inicial.dev || arquivo.ino!==inicial.ino) throw new Error('consumidor externo mudou antes da leitura');
        const buffer=Buffer.alloc(65537);let pos=0, n;
        while(pos<buffer.length && (n=readSync(fd,buffer,pos,buffer.length-pos,null))>0) pos+=n;
        if(pos>65536) throw new Error('consumidor externo deve ser arquivo regular de até 65536 bytes');
        const final=fstatSync(fd), caminhoFinal=lstatSync(caminho);
        if(final.dev!==inicial.dev || final.ino!==inicial.ino || final.size!==inicial.size || final.mtimeMs!==inicial.mtimeMs || final.ctimeMs!==inicial.ctimeMs ||
           !caminhoFinal.isFile() || caminhoFinal.isSymbolicLink() || caminhoFinal.dev!==inicial.dev || caminhoFinal.ino!==inicial.ino || realpathSync(`/proc/self/fd/${fd}`)!==alvo)
            throw new Error('consumidor externo mudou durante a leitura');
        const bytes=buffer.subarray(0,pos), texto=bytes.toString('utf8');
        if(!Buffer.from(texto,'utf8').equals(bytes) || /[\0\ufffd]/.test(texto)) throw new Error('consumidor externo contém texto inválido');
        const origemAquiDepois=await runGit(raiz,['remote','get-url','origin']), origemForaDepois=await runGit(topo,['remote','get-url','origin']);
        if(origemAquiDepois.err || origemForaDepois.err || origemComparavel(origemAquiDepois.stdout)!==origem || origemComparavel(origemForaDepois.stdout)!==origem)
            throw new Error('origin mudou durante leitura do consumidor');
        return { declarado, tipo:'checkout', origemHash:createHash('sha256').update(origem).digest('hex'), hash:createHash('sha256').update(bytes).digest('hex'), texto };
    } finally {if(fd!==undefined)closeSync(fd);}
}

async function fixarReferencias(raiz, plano) {
    const saida = [];
    for (const declarado of referenciasDeclaradas(plano)) {
        if (consumidorExterno(declarado)) {
            saida.push(await fotografarConsumidorExterno(raiz, declarado));
            continue;
        }
        const m = /^ref:([A-Za-z0-9][A-Za-z0-9._/-]*):(.+)$/.exec(declarado);
        if (!m || m[1].includes('..') || m[1].includes('//') || m[2].startsWith('/') || m[2].includes('\\') || m[2].split('/').some(p => !p || p === '.' || p === '..') || /[\r\n]/.test(m[2]))
            throw new Error(`referência de consumidor inválida: ${declarado}`);
        const ref = await runGit(raiz, ['rev-parse', '--verify', '--end-of-options', `${m[1]}^{commit}`]);
        const commit = ref.stdout.trim();
        if (ref.err || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(commit)) throw new Error(`referência de consumidor indisponível: ${declarado}`);
        const arquivo = await runGit(raiz, ['ls-tree', '-z', commit, '--', `:(literal)${m[2]}`]);
        const linhas = arquivo.stdout.split('\0').filter(Boolean), item = linhas[0]?.match(/^(100644|100755) blob [a-f0-9]+\t([\s\S]+)$/);
        if (arquivo.err || linhas.length !== 1 || !item || item[2] !== m[2]) throw new Error(`consumidor não é arquivo regular: ${declarado}`);
        saida.push({ declarado, commit });
    }
    return saida;
}
function compromissoDoPlano({ id, raiz, base, hash, fingerprint, elencoHash, cadeiaHash, referenciasFixadas }) {
    const partes = ['hii-codex/plano/v1', id, realpathSync(raiz), base, hash, fingerprint, elencoHash, cadeiaHash];
    if (referenciasFixadas.length) { partes[0] = 'hii-codex/plano/v2'; partes.push(referenciasFixadas); }
    return createHash('sha256').update(JSON.stringify(partes)).digest('hex');
}

export async function avaliarRascunho(estado, plano, raiz) {
    validarPlano(plano);
    if (plano.id !== estado.id || plano.sessaoId !== estado.id || plano.repo !== estado.repo || plano.objetivo.trim() !== estado.objetivo.trim())
        throw new Error('rascunho pertence a outra execução, repositório ou objetivo');
    const elenco = lerElenco(raiz);
    const previstos = [...new Set(plano.microtasks.filter(m => m.escopo !== 'read-only' && elenco.especialistas.find(e => e.id === m.agente)?.escopo === 'escreve').flatMap(m => m.arquivos))];
    const contrato = gatilhoDeContrato({ raiz, textos:[estado.objetivo, ...textosDoPlanejador(plano, raiz)], previstos });
    const tabelas = faltasDasTabelas(plano, { raiz, fasesAnteriores: !!estado.fasesAnteriores?.tem, garantiasObrigatorias: true, contrato });
    const avisosContratos = faltasDosContratos(plano, contrato).avisos;
    // Todo rascunho aqui é novo; a tolerância histórica para planos antigos não se aplica.
    const pendencias = [...tabelas.faltas, ...await conferirGarantiasNaBase(raiz, estado, plano), ...avisosDosRequisitos(plano)];
    const fontes = conferirFontesDasDecisoes(plano, { falas: null, lerArquivo: caminho => lerFonteSegura(raiz, caminho) });
    pendencias.push(...fontes.recusadas.map(r => `decisão ${r.indice + 1}: ${r.motivo}`));
    if (Array.isArray(plano.decisoesDoDono) && plano.decisoesDoDono.length) pendencias.push('fontes das decisões do dono ainda exigem conferência de autoria');
    let referenciasFixadas = [];
    try {
        referenciasFixadas = estado.status !== 'READY' && Array.isArray(estado.aprovacaoDoPlano?.referenciasFixadas)
            ? estado.aprovacaoDoPlano.referenciasFixadas : await fixarReferencias(raiz, plano);
        if (!referenciasFixadasValidas(plano, referenciasFixadas)) throw new Error('referências fixadas não correspondem ao plano');
    } catch (e) { pendencias.push(e.message); }
    if (estado.status === 'READY' && Array.isArray(plano.contratos) && plano.contratos.length) {
        try { await contextoDosContratosGate(raiz, plano, (await arvoreDoTrabalho(raiz)).arvore, referenciasFixadas); }
        catch (e) { pendencias.push(`consumidor do contrato: ${e.message}`); }
    }
    const nomes = elenco.especialistas.map(e => e.id);
    if (new Set(nomes).size !== nomes.length) pendencias.push('elenco contém IDs de especialistas duplicados');
    const provador = provadorDaCadeia(raiz);
    const temProvador = plano.microtasks.some(m => String(m.agente).toLowerCase() === provador);
    const criteriosDeTeste = new Set(plano.criterios.filter(ehCriterioDeTeste).map(c => c.id));
    for (const m of plano.microtasks) {
        const especialista = elenco.especialistas.find(e => e.id === m.agente);
        if (!especialista) { pendencias.push(`microtask ${m.id}: especialista ${m.agente} não existe no elenco`); continue; }
        if (!['read-only', 'escreve'].includes(especialista.escopo)) { pendencias.push(`microtask ${m.id}: escopo do especialista não é verificável`); continue; }
        if (m.escopo === 'escreve' && especialista.escopo === 'read-only') pendencias.push(`microtask ${m.id}: especialista não tem permissão de escrita`);
        if (temProvador && especialista.papel === 'implementador' && m.escopo !== 'read-only' &&
            (elenco.especialistas.find(e => e.id === provador)?.escopo !== 'escreve' || !provadoresAncestrais(m, plano.microtasks, provador, criteriosDeTeste).length))
            pendencias.push(`microtask ${m.id}: implementação exige provador ancestral escritor com critério de teste compartilhado`);
        const somenteLeitura = m.escopo === 'read-only' || especialista.escopo === 'read-only';
        if (!somenteLeitura && !m.arquivos.length) pendencias.push(`microtask ${m.id}: escritora sem arquivos previstos`);
    }
    let toolsPrevistas;
    try { toolsPrevistas = toolsParaArquivos(raiz, previstos, plano.criterios); }
    catch (e) { pendencias.push(`não foi possível derivar verificadores previstos: ${e.message}`); }
    const toolsHash = toolsPrevistas ? createHash('sha256').update(JSON.stringify(toolsPrevistas)).digest('hex') : null;
    const avisosDeRegua = (plano.aceitesDeRegua ?? []).map(x => `risco de alteração da régua assumido no plano para ${x.arquivo}: ${x.motivo}`);
    const avisosTools = toolsPrevistas?.faltando.length ? [`verificadores obrigatórios previstos fora do plano: ${toolsPrevistas.faltando.map(c => c.id).join(', ')}`] : [];
    let avisosFases = [];
    try {
        const textos = plano.microtasks.flatMap(m => [m.titulo, m.instrucao]);
        const contexto = await contextoDaCadeia(raiz, estado.baseRef, plano.objetivo, { previstos, textos });
        if (contexto.erro) throw new Error(contexto.erro);
        const atuais = fasesAplicaveis(contexto, raiz);
        const futuras = fasesAplicaveis({ ...contexto, arquivos: [...new Set([...contexto.arquivos, ...previstos])] }, raiz);
        const aplicaveis = [...atuais, ...futuras.filter(a => a.fase.id !== 'desenhar' && !atuais.some(x => x.fase.id === a.fase.id))];
        const faltantes = semFasesDispensadas(aplicaveis, plano).filter(a => !candidatasDaFase(a, plano.microtasks, elenco).length);
        if (faltantes.length) avisosFases = [`fases aplicáveis sem microtask candidata: ${faltantes.map(a => `${a.fase.rotulo} (${a.fase.id})`).join(', ')}; a correspondência não comprova conclusão`];
    } catch (e) { avisosFases = [`não foi possível avaliar fases previstas: ${e.message}`]; }
    const elencoHash = createHash('sha256').update(JSON.stringify(elenco.especialistas)).digest('hex');
    const cadeiaHash = createHash('sha256').update(JSON.stringify(lerCadeia(raiz).fases)).digest('hex');
    return { pendencias, avisos: [...tabelas.avisos, ...elenco.avisos, ...avisosTools, ...avisosFases, ...avisosContratos, ...avisosDeRegua], risco: tabelas.gatilho, elencoHash, cadeiaHash, toolsHash, referenciasFixadas };
}

export async function registrarRascunhoCodex({ raiz, id, plano, rascunhoAnterior = null }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'rascunho');
    try {
        const { estado } = lerExecucao(raiz, id);
        if (estado.status !== 'READY') throw new Error('rascunho exige execução em READY');
        if (rascunhoAnterior !== null && estado.rascunho?.hash !== rascunhoAnterior) throw new Error('rascunho mudou antes da revisão');
        const antes = JSON.stringify(estado), fingerprint = await fingerprintDoTrabalho(raiz);
        const avaliacao = await avaliarRascunho(estado, plano, raiz);
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes) throw new Error('estado mudou durante avaliação do rascunho');
        if (await fingerprintDoTrabalho(raiz) !== fingerprint) throw new Error('árvore mudou durante avaliação do rascunho');
        const documento = `${JSON.stringify(plano, null, 2)}\n`;
        const hash = createHash('sha256').update(documento).digest('hex');
        const nome = `rascunho-${randomUUID()}.json`;
        mkdirSync(join(dir, 'rascunhos'), { recursive: true, mode: 0o700 });
        escreverAtomico(join(dir, 'rascunhos', nome), documento);
        estado.rascunho = { arquivo: nome, hash, criadoEm: new Date().toISOString(), ...avaliacao };
        salvarExecucao(dir, estado);
        if (JSON.stringify(lerExecucao(raiz, id).estado.rascunho) !== JSON.stringify(estado.rascunho)) throw new Error('rascunho não foi persistido');
        return { id, ...estado.rascunho, status: estado.status, aprovado: false };
    } finally { soltarTravaDoLaco(dir); }
}

function lerDocumentoDoRascunho(dir, rascunho, hash) {
    if (!rascunho || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash) || rascunho.hash !== hash ||
        !/^rascunho-[a-f0-9-]{36}\.json$/.test(rascunho.arquivo ?? '')) throw new Error('hash ou rascunho inválido');
    const arquivo = join(dir, 'rascunhos', rascunho.arquivo);
    const stat = lstatSync(arquivo);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw new Error('arquivo de rascunho inválido');
    const documento = readFileSync(arquivo, 'utf8');
    if (createHash('sha256').update(documento).digest('hex') !== hash) throw new Error('rascunho foi alterado');
    return { arquivo, plano: JSON.parse(documento) };
}

export async function mostrarRascunhoCodex({ raiz, id }) {
    const { dir, estado } = lerExecucao(raiz, id);
    if (estado.status !== 'READY') throw new Error('consulta de rascunho exige execução em READY');
    const antes = JSON.stringify(estado), fingerprint = await fingerprintDoTrabalho(raiz);
    const { arquivo, plano } = lerDocumentoDoRascunho(dir, estado.rascunho, estado.rascunho?.hash);
    const avaliacao = await avaliarRascunho(estado, plano, raiz);
    if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || await fingerprintDoTrabalho(raiz) !== fingerprint ||
        createHash('sha256').update(readFileSync(arquivo)).digest('hex') !== estado.rascunho.hash) throw new Error('estado, árvore ou rascunho mudou durante consulta');
    return { id, hash: estado.rascunho.hash, plano, avaliacao, elencoMudou: avaliacao.elencoHash !== estado.rascunho.elencoHash, cadeiaMudou: avaliacao.cadeiaHash !== estado.rascunho.cadeiaHash, toolsMudaram: avaliacao.toolsHash !== estado.rascunho.toolsHash, referenciasMudaram:JSON.stringify(avaliacao.referenciasFixadas) !== JSON.stringify(estado.rascunho.referenciasFixadas ?? []), aprovado: false };
}

// Caminho opcional por chave fixada na abertura. A assinatura comprova posse da
// chave, não identidade do operador. Não autoriza gastos ou despacho automático.
export async function aprovarRascunhoAssinado({ raiz, id, hash }, opcoes = {}) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'plano');
    try {
        const { estado } = lerExecucao(raiz, id);
        if (estado.status !== 'READY') throw new Error('aprovação exige execução em READY');
        const rascunho = estado.rascunho;
        const { arquivo, plano } = lerDocumentoDoRascunho(dir, rascunho, hash);
        const antes = JSON.stringify(estado);
        const fingerprint = await fingerprintDoTrabalho(raiz);
        const avaliacao = await avaliarRascunho(estado, plano, raiz);
        if (avaliacao.pendencias.length) throw new Error(`rascunho tem pendências: ${avaliacao.pendencias.join('; ')}`);
        if (avaliacao.elencoHash !== rascunho.elencoHash || avaliacao.cadeiaHash !== rascunho.cadeiaHash || avaliacao.toolsHash !== rascunho.toolsHash) throw new Error('elenco, cadeia ou verificadores mudaram desde o rascunho');
        if (JSON.stringify(avaliacao.referenciasFixadas) !== JSON.stringify(rascunho.referenciasFixadas ?? [])) throw new Error('referências mudaram desde o rascunho');
        const chave = lerChave(opcoes.env ?? process.env);
        if (!chave || !estado.chaveDoAval || chave.id !== estado.chaveDoAval.id || chave.publica !== estado.chaveDoAval.publica)
            throw new Error('chave confiável não corresponde à fixada na abertura');
        const compromisso = compromissoDoPlano({ id, raiz, base:estado.baseRef, hash, fingerprint, elencoHash:avaliacao.elencoHash, cadeiaHash:avaliacao.cadeiaHash, referenciasFixadas:avaliacao.referenciasFixadas });
        const assinatura = await assinarAval({ chave, execucao: compromisso, fingerprint: hash }, opcoes);
        if (!assinaturaConfere(estado.chaveDoAval, assinatura, compromisso, hash)) throw new Error('assinatura do plano inválida');
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || await fingerprintDoTrabalho(raiz) !== fingerprint ||
            createHash('sha256').update(readFileSync(arquivo)).digest('hex') !== hash) throw new Error('estado, árvore ou rascunho mudou durante a assinatura');
        const novaAvaliacao = await avaliarRascunho(estado, plano, raiz);
        if (JSON.stringify(novaAvaliacao) !== JSON.stringify(avaliacao)) throw new Error('critérios do rascunho mudaram durante a assinatura');
        if (JSON.stringify(lerExecucao(raiz, id).estado) !== antes || await fingerprintDoTrabalho(raiz) !== fingerprint ||
            createHash('sha256').update(readFileSync(arquivo)).digest('hex') !== hash) throw new Error('estado, árvore ou rascunho mudou antes da gravação');
        const revisao = proximaRevisao(dir), salvo = salvarPlano(dir, plano, revisao);
        if (salvo.hash !== hash) throw new Error('hash do plano salvo diverge');
        Object.assign(estado, { planoRevisao: revisao, planoHash: hash, status: 'PLAN_APPROVED',
            aprovacaoDoPlano: { tipo: 'assinatura-chave', compromisso, assinatura, fingerprint, elencoHash: avaliacao.elencoHash, cadeiaHash: avaliacao.cadeiaHash, referenciasFixadas:avaliacao.referenciasFixadas, autoriaHumanaVerificada: false } });
        salvarExecucao(dir, estado);
        const gravado = lerExecucao(raiz, id).estado;
        if (gravado.planoHash !== hash || gravado.planoRevisao !== revisao || gravado.status !== 'PLAN_APPROVED') throw new Error('plano não foi persistido');
        return { id, revisao, hash, status: gravado.status, tipo: 'assinatura-chave', avisos: avaliacao.avisos, referenciasFixadas:avaliacao.referenciasFixadas, autoriaHumanaVerificada: false };
    } finally { soltarTravaDoLaco(dir); }
}

// Verifica a assinatura e o elenco atual sem confundir a árvore inicial do plano
// com a árvore em evolução durante a implementação.
export function assinaturaDoPlanoVigente({ raiz, id }) {
    try {
        const { dir, estado } = lerExecucao(raiz, id), a = estado.aprovacaoDoPlano;
        if (!['PLAN_APPROVED', 'EXECUTING', 'EXECUTED', 'REVIEWED'].includes(estado.status) || a?.tipo !== 'assinatura-chave' ||
            typeof estado.planoHash !== 'string' || !/^[a-f0-9]{64}$/.test(estado.planoHash) ||
            typeof a.fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(a.fingerprint)) return false;
        const planoSalvo = lerPlano(dir, estado.planoRevisao);
        if (planoSalvo.hash !== estado.planoHash || !referenciasFixadasValidas(planoSalvo.plano, a.referenciasFixadas ?? [])) return false;
        const elencoHash = createHash('sha256').update(JSON.stringify(lerElenco(raiz).especialistas)).digest('hex');
        const cadeiaHash = createHash('sha256').update(JSON.stringify(lerCadeia(raiz).fases)).digest('hex');
        if (a.elencoHash !== elencoHash || a.cadeiaHash !== cadeiaHash) return false;
        const compromisso = compromissoDoPlano({ id, raiz, base:estado.baseRef, hash:estado.planoHash, fingerprint:a.fingerprint, elencoHash:a.elencoHash, cadeiaHash:a.cadeiaHash, referenciasFixadas:a.referenciasFixadas ?? [] });
        return a.compromisso === compromisso && assinaturaConfere(estado.chaveDoAval, a.assinatura, compromisso, estado.planoHash);
    } catch { return false; }
}
