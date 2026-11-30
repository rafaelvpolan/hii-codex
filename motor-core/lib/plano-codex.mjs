// Registro de rascunho: valida contrato, não aprova plano nem autoriza despacho.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { validarPlano } from './contrato.mjs';
import { faltasDasTabelas, garantiasDaBase, temTesteChamado } from './risco.mjs';
import { lerElenco } from './despacho.mjs';
import { conferirFontesDasDecisoes } from './decisoes-do-dono.mjs';
import { runGit } from './git.mjs';
import { escreverAtomico, fingerprintDoTrabalho } from './evidencias.mjs';
import { ARQUIVO_DA_TRAVA, lerExecucao, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';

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
export async function avaliarRascunho(estado, plano, raiz) {
    validarPlano(plano);
    if (plano.id !== estado.id || plano.sessaoId !== estado.id || plano.repo !== estado.repo || plano.objetivo.trim() !== estado.objetivo.trim())
        throw new Error('rascunho pertence a outra execução, repositório ou objetivo');
    const tabelas = faltasDasTabelas(plano, { raiz, fasesAnteriores: !!estado.fasesAnteriores?.tem, garantiasObrigatorias: true });
    const pendencias = [...tabelas.faltas, ...await conferirGarantiasNaBase(raiz, estado, plano)];
    const fontes = conferirFontesDasDecisoes(plano, { falas: null, lerArquivo: caminho => lerFonteSegura(raiz, caminho) });
    pendencias.push(...fontes.recusadas.map(r => `decisão ${r.indice + 1}: ${r.motivo}`));
    if (Array.isArray(plano.decisoesDoDono) && plano.decisoesDoDono.length) pendencias.push('fontes das decisões do dono ainda exigem conferência de autoria');
    const elenco = lerElenco(raiz);
    const nomes = elenco.especialistas.map(e => e.id);
    if (new Set(nomes).size !== nomes.length) pendencias.push('elenco contém IDs de especialistas duplicados');
    for (const m of plano.microtasks) {
        const especialista = elenco.especialistas.find(e => e.id === m.agente);
        if (!especialista) { pendencias.push(`microtask ${m.id}: especialista ${m.agente} não existe no elenco`); continue; }
        if (!['read-only', 'escreve'].includes(especialista.escopo)) { pendencias.push(`microtask ${m.id}: escopo do especialista não é verificável`); continue; }
        if (m.escopo === 'escreve' && especialista.escopo === 'read-only') pendencias.push(`microtask ${m.id}: especialista não tem permissão de escrita`);
        const somenteLeitura = m.escopo === 'read-only' || especialista.escopo === 'read-only';
        if (!somenteLeitura && !m.arquivos.length) pendencias.push(`microtask ${m.id}: escritora sem arquivos previstos`);
    }
    const elencoHash = createHash('sha256').update(JSON.stringify(elenco.especialistas)).digest('hex');
    return { pendencias, avisos: [...tabelas.avisos, ...elenco.avisos], risco: tabelas.gatilho, elencoHash };
}

export async function registrarRascunhoCodex({ raiz, id, plano }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'rascunho');
    try {
        const { estado } = lerExecucao(raiz, id);
        if (estado.status !== 'READY') throw new Error('rascunho exige execução em READY');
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
