import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { RAIZ_MOTOR } from './estado.mjs';
const PARALELO_DE_ESCRITA = process.env.MOTOR_PARALELO_ESCRITA === '1';
export const CAMPOS_DO_MOTOR = Object.freeze(['ferramentas', 'negadas', 'escopo', 'permissionMode']);
const avisosJaDados = new Set();
export function arquivoDoElencoDoMotor() {
    return process.env.MOTOR_ELENCO_FILE || join(RAIZ_MOTOR, 'config', 'especialistas.json');
}
export function arquivoDoElenco(raiz = '') {
    const local = raiz ? join(raiz, '.motor', 'especialistas.json') : '';
    if (local && existsSync(local))
        return local;
    return arquivoDoElencoDoMotor();
}
function travarPermissao(e, doMotor, caminho, avisos) {
    const saida = { ...e };
    for (const campo of CAMPOS_DO_MOTOR) {
        delete saida[campo];
        if (doMotor?.[campo] !== undefined)
            saida[campo] = doMotor[campo];
    }
    // Identificador definido só no repositório não concede escrita ao próprio código.
    if (!doMotor) {
        saida.escopo = 'read-only';
        avisos.push(`${caminho}: especialista local ${e.id} sem permissão do motor; escopo limitado a read-only`);
    }
    for (const campo of CAMPOS_DO_MOTOR) {
        if (e[campo] === undefined || JSON.stringify(e[campo]) === JSON.stringify(saida[campo]))
            continue;
        avisos.push(`elenco local ${caminho}: "${campo}" de ${e.id} ignorado (${JSON.stringify(e[campo]).slice(0, 80)}) — ${CAMPOS_DO_MOTOR.join(', ')} so vem do elenco do motor${doMotor ? '' : ` (${e.id} nao existe nele)`}`);
    }
    return saida;
}
function lerCru(caminho) {
    if (!existsSync(caminho))
        throw new Error(`especialistas.json nao encontrado em ${caminho}`);
    return JSON.parse(readFileSync(caminho, 'utf8'));
}
export function lerElenco(raiz = '') {
    const caminho = arquivoDoElenco(raiz);
    const cru = lerCru(caminho);
    let especialistas = cru.especialistas ?? [];
    if (!especialistas.length)
        throw new Error('especialistas.json sem elenco — o despacho ficaria sem ninguem para chamar');
    for (const e of especialistas) {
        if (!e.id || !e.area || !e.papel || !e.instrucao)
            throw new Error(`especialista incompleto: ${JSON.stringify(e).slice(0, 120)}`);
    }
    const avisos = [];
    const doMotor = arquivoDoElencoDoMotor();
    if (caminho !== doMotor) {
        const motor = existsSync(doMotor) ? (lerCru(doMotor).especialistas ?? []) : [];
        especialistas = especialistas.map(e => travarPermissao(e, motor.find(m => m.id === e.id), caminho, avisos));
    }
    for (const a of avisos) {
        if (avisosJaDados.has(a))
            continue;
        avisosJaDados.add(a);
        process.stderr.write(`motor: AVISO ${a}\n`);
    }
    const perfis = cru.perfisDeExecucao ?? {};
    const perfisDasLentes = cru.perfisDasLentes ?? {};
    return { maxPorFase: Number(cru.maxPorFase) || 4, especialistas, perfis, perfisDasLentes, caminho, avisos };
}
export function perfilDePapel(papel, perfis) {
    for (const [nome, p] of Object.entries(perfis ?? {})) {
        if (nome.startsWith('_'))
            continue;
        if ((p.papeis ?? []).includes(papel))
            return { nome, modelo: p.modelo, effort: p.effort };
    }
    return { nome: 'executor', modelo: 'padrao-cli-codex', effort: 'medium' };
}
export function perfilDaLente(lente, elenco) {
    const id = typeof lente === 'string' ? lente : (lente?.base ?? lente?.id ?? '');
    const base = String(id).split('@')[0];
    const nome = elenco?.perfisDasLentes?.[base];
    const p = typeof nome === 'string' && !nome.startsWith('_') ? elenco?.perfis?.[nome] : null;
    if (p?.modelo)
        return { nome, modelo: p.modelo, effort: p.effort };
    return perfilDePapel('auditor', elenco?.perfis);
}
function casa(e, campo, valor) {
    return !!e[campo] && new RegExp(e[campo], campo === 'arquivos' && e.arquivosCaseSensitive === true ? '' : 'i').test(valor);
}
const DEPS_DE_FRONT = /^(?:react|react-dom|react-native|vue|nuxt|next|svelte|@sveltejs\/kit|vite|@angular\/core|solid-js|preact|astro)$/i;
function depsDoPacote(raiz, arquivo, cache) {
    const limite = resolve(raiz);
    const dentro = (raiz, caminho) => {
        const rel = relative(raiz, caminho);
        return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
    };
    let realLimite;
    try { realLimite = realpathSync(limite); } catch { return []; }
    let dir = dirname(resolve(limite, arquivo));
    while (dentro(limite, dir)) {
        if (existsSync(dir)) {
            try { if (!dentro(realLimite, realpathSync(dir))) return []; }
            catch { return []; }
        }
        if (cache.has(dir))
            return cache.get(dir);
        const manifesto = join(dir, 'package.json');
        if (existsSync(manifesto)) {
            try { if (!dentro(realLimite, realpathSync(manifesto))) return []; }
            catch { return []; }
            let nomes = [];
            try {
                const pkg = JSON.parse(readFileSync(manifesto, 'utf8'));
                nomes = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies });
            }
            catch { }
            cache.set(dir, nomes);
            return nomes;
        }
        if (dir === limite)
            break;
        dir = dirname(dir);
    }
    return [];
}
export function pacoteComFront(raiz, arquivo, cache = new Map()) {
    return depsDoPacote(raiz, arquivo, cache).some(d => DEPS_DE_FRONT.test(d));
}
function casaComFront(e, arquivo, ctx, cache) {
    if (!casa(e, 'arquivosComFront', arquivo))
        return false;
    let rx = DEPS_DE_FRONT;
    if (e.depsDeFront) {
        try {
            rx = new RegExp(e.depsDeFront, 'i');
        }
        catch { }
    }
    const deps = ctx.raiz ? depsDoPacote(ctx.raiz, arquivo, cache) : (ctx.deps ?? []);
    return deps.some(d => rx.test(d));
}
export function decidirEspecs(ctx, elenco) {
    const arquivos = ctx.arquivos ?? [];
    const deps = ctx.deps ?? [];
    const titulo = ctx.titulo ?? '';
    const pacotes = new Map();
    const candidatos = elenco.especialistas
        .filter(e => !ctx.papel || e.papel === ctx.papel)
        .filter(e => ctx.incluirManuais || !e.manual);
    const porId = new Map();
    const somar = (e, arquivo, motivo) => {
        const atual = porId.get(e.id) ?? { e, arquivos: [], motivo };
        if (arquivo && !atual.arquivos.includes(arquivo))
            atual.arquivos.push(arquivo);
        porId.set(e.id, atual);
    };
    for (const arquivo of arquivos) {
        for (const e of candidatos) {
            if (casa(e, 'arquivos', arquivo))
                somar(e, arquivo, 'arquivo do diff');
            else if (casaComFront(e, arquivo, ctx, pacotes))
                somar(e, arquivo, 'arquivo do diff');
        }
    }
    if (!porId.size) {
        for (const e of candidatos) {
            if (deps.some(d => casa(e, 'deps', d)))
                somar(e, '', 'dependencia do projeto');
            else if (titulo && casa(e, 'titulo', titulo))
                somar(e, '', 'titulo da tarefa');
        }
    }
    if (!porId.size) {
        const padrao = candidatos.find(e => e.padrao) ?? candidatos[0];
        if (padrao)
            somar(padrao, '', 'nenhum gatilho especifico casou');
    }
    return [...porId.values()]
        .sort((a, b) => a.e.id.localeCompare(b.e.id))
        .slice(0, elenco.maxPorFase)
        .map(({ e, arquivos, motivo }) => ({
        id: e.id, nome: e.nome ?? e.id, area: e.area, papel: e.papel, escopo: e.escopo ?? 'escreve',
        perfil: perfilDePapel(e.papel, elenco.perfis), instrucao: e.instrucao, arquivos, motivo,
        ...(e.skills?.length ? { skills: e.skills } : {}),
    }));
}
export function ondasDeDespacho(especs) {
    const ondas = [];
    for (const spec of especs) {
        if (spec.escopo === 'read-only') {
            (ondas[0] ??= []).push(spec);
            continue;
        }
        if (!PARALELO_DE_ESCRITA) {
            ondas.push([spec]);
            continue;
        }
        const exclusivo = spec.arquivos.length === 0;
        let alocado = false;
        for (const onda of ondas) {
            const escritores = onda.filter(s => s.escopo !== 'read-only');
            const conflito = exclusivo
                ? escritores.length > 0
                : escritores.some(s => s.arquivos.length === 0 || s.arquivos.some(a => spec.arquivos.includes(a)));
            if (!conflito) {
                onda.push(spec);
                alocado = true;
                break;
            }
        }
        if (!alocado)
            ondas.push([spec]);
    }
    return ondas.filter(o => o.length);
}
export function explicarDespacho(especs) {
    return ondasDeDespacho(especs).map((onda, i) => {
        const soLeitura = onda.every(s => s.escopo === 'read-only');
        const cabeca = onda.length > 1 && soLeitura ? ' (paralelo: read-only nao disputa o worktree)' : onda.length > 1 ? ' (paralelo)' : '';
        const corpo = onda.map(s => `    ${s.nome} [${s.papel}/${s.escopo}/perfil ${s.perfil.nome}:${s.perfil.modelo}] — ${s.area}\n      entrou por: ${s.motivo}\n      arquivos: ${s.arquivos.join(', ') || '(sem conjunto declarado)'}`);
        return `  onda ${i + 1}${cabeca}:\n${corpo.join('\n')}`;
    }).join('\n');
}
