import { accessSync, constants, existsSync, lstatSync, realpathSync, readFileSync } from 'node:fs';
import { delimiter, isAbsolute, join, relative, sep } from 'node:path';
const INFORMATIVAS = /security|secret|audit/i;
const PRECISA_DE_SHELL = /(\|\||&&|[|;<>`]|\$\(|\{\s|\s\})/;
export function tokenizar(linha) {
    const tokens = [];
    let atual = '';
    let aspas = '';
    for (const ch of String(linha)) {
        if (aspas) {
            if (ch === aspas)
                aspas = '';
            else
                atual += ch;
            continue;
        }
        if (ch === '"' || ch === "'") {
            aspas = ch;
            continue;
        }
        if (/\s/.test(ch)) {
            if (atual)
                tokens.push(atual);
            atual = '';
            continue;
        }
        atual += ch;
    }
    if (atual)
        tokens.push(atual);
    return tokens;
}
export function escalar(valor) {
    const cru = valor.trim().replace(/\s+#.*$/, '');
    if (cru.startsWith('"') && cru.endsWith('"') && cru.length >= 2)
        return cru.slice(1, -1).replace(/\\(["\\])/g, '$1');
    if (cru.startsWith("'") && cru.endsWith("'") && cru.length >= 2)
        return cru.slice(1, -1).replace(/''/g, "'");
    return cru;
}
export function toolsDoCodefox(yaml) {
    const tools = [];
    let dentro = false;
    let atual = null;
    let acumulando = null;
    for (const linha of yaml.split(/\r?\n/)) {
        if (/^tools:\s*$/.test(linha)) {
            dentro = true;
            continue;
        }
        if (!dentro)
            continue;
        if (/^\S/.test(linha))
            break;
        const cabecalho = linha.match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
        if (cabecalho) {
            atual = { id: cabecalho[1], command: '', working_dir: '', timeout_seconds: 0, paths: [] };
            acumulando = null;
            tools.push(atual);
            continue;
        }
        if (!atual)
            continue;
        const campo = linha.match(/^ {4}(command|working_dir|timeout_seconds):\s*(.+)$/);
        if (campo) {
            if (campo[1] === 'timeout_seconds')
                atual.timeout_seconds = Number(escalar(campo[2])) || 0;
            else
                atual[campo[1]] = escalar(campo[2]);
            continue;
        }
        const abre = linha.match(/^ {4}paths:\s*\[(.*)$/);
        if (abre) {
            acumulando = abre[1].includes(']') ? null : [];
            const primeira = abre[1].split(']')[0];
            atual.paths = primeira.split(',').map(p => escalar(p)).filter(Boolean);
            continue;
        }
        if (acumulando !== null && atual.paths.length >= 0 && /^\s{5,}/.test(linha) && /["']/.test(linha)) {
            const fim = linha.includes(']');
            const corpo = linha.split(']')[0];
            atual.paths.push(...corpo.split(',').map(p => escalar(p)).filter(Boolean));
            if (fim)
                acumulando = null;
            continue;
        }
    }
    return tools.filter(t => t.command);
}
export function globParaRegex(glob) {
    let rx = '';
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === '*') {
            if (glob[i + 1] === '*') {
                rx += '.*';
                i++;
                if (glob[i + 1] === '/')
                    i++;
            }
            else {
                rx += '[^/]*';
            }
            continue;
        }
        if (c === '?') {
            rx += '[^/]';
            continue;
        }
        rx += /[.+^${}()|[\]\\]/.test(c) ? `\\${c}` : c;
    }
    return new RegExp(`^${rx}$`);
}
export function areasDoDiff(arquivos) {
    const dirs = new Set();
    for (const a of arquivos) {
        const partes = a.split('/');
        if (partes.length > 1)
            dirs.add(partes[0]);
    }
    return [...dirs].sort();
}
export function tocaODiff(paths, arquivos) {
    if (!paths.length)
        return true;
    return paths.some(p => {
        const rx = globParaRegex(p);
        return arquivos.some(a => rx.test(a));
    });
}
export function podeParalelizar(id, comando) {
    if (/--build|\s-b(?:\s|$)/.test(comando))
        return false;
    if (/build|test|jest|vitest|mocha|pytest|phpunit|cypress|playwright|e2e|migrat|seed|deploy/i.test(`${id} ${comando}`))
        return false;
    return /lint|eslint|prettier|format|audit|typecheck|type-check|tsc|stylelint|biome|ruff|vet|clippy|phpstan|pint|knip|depcheck/i.test(`${id} ${comando}`);
}
function noPath(binario) {
    for (const parte of (process.env.PATH ?? '').split(delimiter)) {
        if (!parte)
            continue;
        try {
            accessSync(join(parte, binario), constants.X_OK);
            return true;
        }
        catch { }
    }
    return false;
}
function criterioDaTool(t) {
    const segundos = t.timeout_seconds > 0 ? t.timeout_seconds : 240;
    const shell = PRECISA_DE_SHELL.test(t.command);
    const tokens = shell ? ['bash', '-lc', t.command] : tokenizar(t.command);
    return {
        id: t.id.replace(/[^A-Za-z0-9_-]/g, '-'),
        descricao: `${t.command} termina com exit=0`,
        obrigatorio: !INFORMATIVAS.test(t.id),
        paralelo: podeParalelizar(t.id, t.command),
        comando: {
            binario: tokens[0] ?? '',
            argumentos: tokens.slice(1),
            diretorio: t.working_dir || '.',
            timeoutMs: Math.min(900000, segundos * 1000),
        },
    };
}
export function criteriosDoCodefox(raizDoRepo, areas = [], arquivos = []) {
    const arquivo = join(raizDoRepo, '.codefox.yaml');
    try {
        lstatSync(arquivo);
        const rel = relative(realpathSync(raizDoRepo), realpathSync(arquivo));
        if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) throw new Error('.codefox.yaml aponta para fora do repositório');
    } catch (erro) {
        if (erro.code !== 'ENOENT' || existsSync(arquivo)) throw erro;
        try { lstatSync(arquivo); } catch (ausente) { if (ausente.code === 'ENOENT') return { criterios: [], shell: [], escopo: 'sem .codefox.yaml', semBinario: [] }; throw ausente; }
        throw new Error('.codefox.yaml é um link quebrado');
    }
    if (!existsSync(arquivo))
        return { criterios: [], shell: [], escopo: 'sem .codefox.yaml', semBinario: [] };
    const tools = toolsDoCodefox(readFileSync(arquivo, 'utf8'));
    let filtradas = tools;
    let escopo = `todas as ${tools.length} tools (sem diff para escopar)`;
    if (arquivos.length) {
        filtradas = tools.filter(t => tocaODiff(t.paths, arquivos));
        escopo = `${filtradas.length} de ${tools.length} tools que o diff toca`;
    }
    else if (areas.length) {
        filtradas = tools.filter(t => areas.some(a => (t.working_dir || '.') === a || (t.working_dir || '.').startsWith(`${a}/`) || a.startsWith(`${t.working_dir}/`) || (t.paths.length > 0 && tocaODiff(t.paths, [`${a}/`]))));
        escopo = `${filtradas.length} de ${tools.length} tools da area ${areas.join(', ')}`;
    }
    const semBinario = [];
    const criterios = filtradas.map(criterioDaTool).filter(c => c.comando.binario).map(c => {
        const bin = c.comando.binario;
        if (bin.startsWith('./')) {
            if (!existsSync(join(raizDoRepo, c.comando.diretorio, bin.slice(2))))
                semBinario.push(`${c.id} (runner ausente: ${c.comando.diretorio}/${bin.slice(2)} — rode o install)`);
            return c;
        }
        if (!bin.includes('/') && !noPath(bin))
            semBinario.push(`${c.id} (${bin})`);
        return c;
    });
    return { criterios, shell: filtradas.filter(t => PRECISA_DE_SHELL.test(t.command)).map(t => t.id), escopo, semBinario };
}
export function planoEsqueleto(dados) {
    const criterios = dados.criterios.length ? dados.criterios : [
        { id: 'validacao', descricao: 'Definir uma verificacao executavel para o objetivo', obrigatorio: true },
    ];
    return {
        versao: 1,
        id: dados.id,
        repo: dados.repo,
        sessaoId: dados.id,
        objetivo: dados.objetivo,
        risco: 'low',
        criterios,
        microtasks: [
            {
                id: 'implementacao',
                titulo: dados.objetivo.slice(0, 80),
                instrucao: dados.objetivo,
                agente: 'dumont',
                dependeDe: [],
                arquivos: [],
                criterios: criterios.map(c => c.id),
            },
        ],
        rollout: {
            ativacao: 'PR aprovado pelo humano; sem merge automatico',
            sucesso: 'criterios obrigatorios aprovados e zambot liberado',
            interrupcao: 'falha, evidencia inconclusiva ou parada humana',
            reversao: 'reverter a mudanca revisada',
        },
    };
}
