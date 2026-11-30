// Registro de rascunho: valida contrato, não aprova plano nem autoriza despacho.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { validarPlano } from './contrato.mjs';
import { faltasDasTabelas } from './risco.mjs';
import { escreverAtomico } from './evidencias.mjs';
import { ARQUIVO_DA_TRAVA, lerExecucao, salvarExecucao, soltarTravaDoLaco, tomarTravaDoLaco } from './estado.mjs';

export function avaliarRascunho(estado, plano, raiz) {
    validarPlano(plano);
    if (plano.id !== estado.id || plano.sessaoId !== estado.id || plano.repo !== estado.repo || plano.objetivo.trim() !== estado.objetivo.trim())
        throw new Error('rascunho pertence a outra execução, repositório ou objetivo');
    const tabelas = faltasDasTabelas(plano, { raiz, fasesAnteriores: !!estado.fasesAnteriores?.tem, garantiasObrigatorias: true });
    const pendencias = [...tabelas.faltas];
    if (Array.isArray(plano.decisoesDoDono) && plano.decisoesDoDono.length) pendencias.push('fontes das decisões do dono ainda exigem conferência de autoria');
    if (plano.microtasks.some(m => m.escopo !== 'read-only' && !m.arquivos.length)) pendencias.push('microtask escritora sem arquivos previstos');
    return { pendencias, avisos: tabelas.avisos, risco: tabelas.gatilho };
}

export function registrarRascunhoCodex({ raiz, id, plano }) {
    const { dir } = lerExecucao(raiz, id);
    if (existsSync(join(dir, ARQUIVO_DA_TRAVA))) throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir, 'rascunho');
    try {
        const { estado } = lerExecucao(raiz, id);
        if (estado.status !== 'READY') throw new Error('rascunho exige execução em READY');
        const avaliacao = avaliarRascunho(estado, plano, raiz);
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
