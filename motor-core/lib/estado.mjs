import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escreverAtomico } from './evidencias.mjs';
export const RAIZ_MOTOR = dirname(dirname(fileURLToPath(import.meta.url)));
export const VERSAO_DO_ESTADO = 3;
export const STATUS = ['READY', 'PLAN_APPROVED', 'EXECUTING', 'EXECUTED', 'REVIEWED', 'CERTIFIED', 'HALTED'];
export function slugDoRepo(raizDoRepo) {
    const digest = createHash('sha256').update(raizDoRepo).digest('hex').slice(0, 8);
    return `${basename(raizDoRepo)}-${digest}`;
}
export function homeDoMotor(env = process.env) {
    if (env.MOTOR_HOME)
        return env.MOTOR_HOME;
    return join(env.XDG_STATE_HOME || join(env.HOME || homedir(), '.local', 'state'), 'hii-motor');
}
export function dirDoRepo(raizDoRepo) {
    return join(homeDoMotor(), slugDoRepo(raizDoRepo));
}
function validarId(id) {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new Error('id de execução inválido');
    return id;
}
export function dirDaExecucao(raizDoRepo, id) {
    validarId(id);
    return join(dirDoRepo(raizDoRepo), id);
}
export function idAtual(raizDoRepo) {
    const ponteiro = join(dirDoRepo(raizDoRepo), 'ATUAL');
    if (!existsSync(ponteiro))
        throw new Error('nenhuma execucao aberta neste checkout — comece por: hii abrir "<objetivo>"');
    return readFileSync(ponteiro, 'utf8').trim();
}
export function fixarAtual(raizDoRepo, id) {
    validarId(id);
    mkdirSync(dirDoRepo(raizDoRepo), { recursive: true });
    escreverAtomico(join(dirDoRepo(raizDoRepo), 'ATUAL'), `${id}\n`);
}
export function execucoesDoRepo(raizDoRepo) {
    const dir = dirDoRepo(raizDoRepo);
    if (!existsSync(dir))
        return [];
    return readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== 'revisoes').map(d => d.name).sort();
}
export function lerExecucao(raizDoRepo, id) {
    const alvo = id ?? idAtual(raizDoRepo);
    const dir = dirDaExecucao(raizDoRepo, alvo);
    const arquivo = join(dir, 'estado.json');
    if (!existsSync(arquivo))
        throw new Error(`execucao ${alvo} nao existe em ${dir}`);
    const estado = JSON.parse(readFileSync(arquivo, 'utf8'));
    if (!estado || typeof estado !== 'object' || Array.isArray(estado) || !Number.isSafeInteger(estado.versao) || estado.versao < 1)
        throw new Error('estado de execução inválido: versão ausente ou inválida');
    if (estado.versao > VERSAO_DO_ESTADO)
        throw new Error(`estado gravado por um motor mais novo (versao ${estado.versao}); atualize a instalacao`);
    if (estado.id !== alvo || typeof estado.repoRaiz !== 'string' || !estado.repoRaiz || resolve(estado.repoRaiz) !== resolve(raizDoRepo))
        throw new Error('estado de execução inválido: identidade ou checkout divergente');
    if (!STATUS.includes(estado.status)) throw new Error('estado de execução inválido: status desconhecido');
    return { dir, estado: estado.versao === VERSAO_DO_ESTADO ? estado : migrarEstado(estado) };
}
export function migrarEstado(estado) {
    return {
        ...estado,
        versao: VERSAO_DO_ESTADO,
        migradoDe: estado.versao,
        fases: estado.fases ?? { feitas: [], tentativas: [] },
        agentes: estado.agentes ?? [],
        substituicoes: estado.substituicoes ?? [],
        modo: estado.modo ?? 'plano',
        modoRecomendado: estado.modoRecomendado ?? null,
        reparo: estado.reparo ?? null,
        sabotagem: estado.sabotagem ?? { achados: [], regua: [], lido: false },
        zambot: estado.zambot ?? { voltas: 0, ultimaAssinatura: '', historico: [] },
    };
}
const congeladas = new Set();
export function congelarExecucao(dir) {
    congeladas.add(dir);
}
export function salvarExecucao(dir, estado) {
    if (congeladas.has(dir))
        return estado;
    mkdirSync(dir, { recursive: true });
    escreverAtomico(join(dir, 'estado.json'), JSON.stringify(estado, null, 2) + '\n');
    return estado;
}
export function novaExecucao(dados) {
    return {
        versao: VERSAO_DO_ESTADO,
        id: dados.id,
        criadaEm: new Date().toISOString(),
        repoRaiz: dados.repoRaiz,
        repo: dados.repo,
        base: dados.base,
        objetivo: dados.objetivo,
        status: 'READY',
        planoRevisao: null,
        planoHash: '',
        checkpoint: { feitas: [], fingerprint: '', tentativas: [] },
        zambot: { voltas: 0, ultimaAssinatura: '', historico: [] },
        fases: { feitas: [], tentativas: [] },
        agentes: [],
        substituicoes: [],
        modo: 'plano',
        modoRecomendado: null,
        reparo: null,
        sabotagem: null,
        evidencia: null,
        diario: [],
    };
}
export function anotar(estado, linha) {
    estado.diario.push(`${new Date().toISOString()} ${linha}`);
    if (estado.diario.length > 500)
        estado.diario.splice(0, estado.diario.length - 500);
    return estado;
}
export function salvarPlano(dir, plano, revisao) {
    if (!Number.isSafeInteger(revisao) || revisao < 1) throw new Error('revisão inválida');
    const documento = JSON.stringify(plano, null, 2) + '\n';
    const hash = createHash('sha256').update(documento).digest('hex');
    mkdirSync(join(dir, 'planos'), { recursive: true });
    escreverAtomico(join(dir, 'planos', `revisao-${revisao}.json`), documento);
    return { plano, revisao, hash };
}
export function lerPlano(dir, revisao) {
    if (!Number.isSafeInteger(revisao) || revisao < 1) throw new Error('revisão inválida');
    const arquivo = join(dir, 'planos', `revisao-${revisao}.json`);
    if (!existsSync(arquivo))
        throw new Error(`revisao ${revisao} do plano nao existe`);
    const documento = readFileSync(arquivo, 'utf8');
    return { plano: JSON.parse(documento), revisao, hash: createHash('sha256').update(documento).digest('hex') };
}
export function proximaRevisao(dir) {
    const pasta = join(dir, 'planos');
    if (!existsSync(pasta))
        return 1;
    const revisoes = readdirSync(pasta).map(n => Number(n.match(/^revisao-(\d+)\.json$/)?.[1])).filter(Number.isInteger);
    return revisoes.length ? Math.max(...revisoes) + 1 : 1;
}
export const ARQUIVO_DA_TRAVA = 'laco.trava';
const IDENTIDADE_DA_TRAVA = randomUUID();
const travaDesteProcesso = t => t?.pid === process.pid && t.identidade === IDENTIDADE_DA_TRAVA;
export function pidVivo(pid) {
    if (!Number.isInteger(pid) || pid <= 0)
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (e) {
        return e?.code === 'EPERM';
    }
}
export function lerTravaDoLaco(dir) {
    try {
        const t = JSON.parse(readFileSync(join(dir, ARQUIVO_DA_TRAVA), 'utf8'));
        return { pid: Number(t?.pid), desde: String(t?.desde ?? ''), comando: String(t?.comando ?? ''), identidade: typeof t?.identidade === 'string' ? t.identidade : '' };
    }
    catch {
        return null;
    }
}
export function travaViva(dir, eu = process.pid) {
    const t = lerTravaDoLaco(dir);
    return t && !(t.pid === eu && travaDesteProcesso(t)) && pidVivo(t.pid) ? t : null;
}
export function recusarComLacoVivo(dir, comando) {
    const arquivo = join(dir, ARQUIVO_DA_TRAVA);
    const info = lstatSync(arquivo, { throwIfNoEntry: false });
    if (!info) return;
    if (!info.isFile()) throw new Error(`"hii ${comando}" recusado: trava não é arquivo regular em ${arquivo} — nada foi gravado.`);
    const t = lerTravaDoLaco(dir);
    if (travaDesteProcesso(t)) return;
    if (t && pidVivo(t.pid))
        throw new Error(`"hii ${comando}" recusado: o laco desta execucao esta rodando (pid ${t.pid}) — nada foi gravado.`);
    throw new Error(`"hii ${comando}" recusado: trava de laço inválida ou sem processo vivo em ${arquivo}; inspecione antes de removê-la — nada foi gravado.`);
}
export function tomarTravaDoLaco(dir, comando) {
    mkdirSync(dir, { recursive: true });
    const arquivo = join(dir, ARQUIVO_DA_TRAVA);
    const conteudo = JSON.stringify({ pid: process.pid, identidade: IDENTIDADE_DA_TRAVA, desde: new Date().toISOString(), comando }) + '\n';
    try {
        writeFileSync(arquivo, conteudo, { flag: 'wx', mode: 0o600 });
    } catch (e) {
        if (e?.code !== 'EEXIST') throw e;
        recusarComLacoVivo(dir, comando);
        const atual = lerTravaDoLaco(dir);
        if (travaDesteProcesso(atual)) return;
        throw new Error(`"hii ${comando}": a trava mudou durante a verificação; tente novamente — nada foi gravado.`);
    }
}
export function soltarTravaDoLaco(dir) {
    if (!travaDesteProcesso(lerTravaDoLaco(dir)))
        return;
    try {
        unlinkSync(join(dir, ARQUIVO_DA_TRAVA));
    }
    catch { }
}
