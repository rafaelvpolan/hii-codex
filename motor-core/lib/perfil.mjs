import { accessSync, constants, existsSync, lstatSync, realpathSync, readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { RAIZ_MOTOR } from './estado.mjs';
import { criteriosDoCodefox, podeParalelizar } from './esqueleto.mjs';
const GERENTES = [
    { arquivo: 'pnpm-lock.yaml', binario: 'pnpm' },
    { arquivo: 'yarn.lock', binario: 'yarn' },
    { arquivo: 'bun.lock', binario: 'bun' },
    { arquivo: 'bun.lockb', binario: 'bun' },
    { arquivo: 'package-lock.json', binario: 'npm' },
];
export function arquivoDePerfis() {
    return process.env.MOTOR_PERFIS_FILE || join(RAIZ_MOTOR, 'config', 'perfis.json');
}
export function lerPerfis() {
    const caminho = arquivoDePerfis();
    if (!existsSync(caminho))
        throw new Error(`perfis.json nao encontrado em ${caminho}`);
    const cru = JSON.parse(readFileSync(caminho, 'utf8'));
    if (!Array.isArray(cru.perfis) || !cru.perfis.length)
        throw new Error('perfis.json sem perfil nenhum');
    return cru.perfis;
}
// Recusa áreas externas também quando um componente já existente é link simbólico.
function validarArea(raiz, area) {
    if (typeof area !== 'string' || !area || isAbsolute(area) || area.includes('\\') || area.includes('\0')) throw new Error('área do perfil inválida');
    const base = realpathSync(raiz);
    const alvo = resolve(raiz, area);
    const rel = relative(resolve(raiz), alvo);
    if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) throw new Error('área do perfil fora do repositório');
    let atual = resolve(raiz);
    for (const parte of rel.split(sep).filter(Boolean)) {
        atual = join(atual, parte);
        try { lstatSync(atual); } catch (e) { if (e?.code === 'ENOENT') break; throw e; }
        const real = realpathSync(atual);
        const relativo = relative(base, real);
        if (isAbsolute(relativo) || relativo === '..' || relativo.startsWith(`..${sep}`)) throw new Error('área do perfil aponta para fora do repositório');
    }
}
export function detectarPerfil(raiz, areas = []) {
    for (const area of areas) validarArea(raiz, area);
    validarArea(raiz, '.motor/perfil.json');
    const local = join(raiz, '.motor', 'perfil.json');
    if (existsSync(local)) {
        const cru = JSON.parse(readFileSync(local, 'utf8'));
        if (cru.criterios)
            return { perfil: { id: cru.id ?? 'local', ...cru }, motivo: '.motor/perfil.json do repositorio' };
        const escolhido = lerPerfis().find(p => p.id === cru.id);
        if (!escolhido)
            throw new Error(`.motor/perfil.json aponta perfil "${cru.id}" que nao existe`);
        return { perfil: escolhido, motivo: `.motor/perfil.json escolheu "${cru.id}"` };
    }
    const raizes = [raiz, ...areas.map(a => join(raiz, a))];
    const perfis = lerPerfis();
    for (const perfil of perfis) {
        for (const padrao of perfil.quando ?? []) {
            const rx = new RegExp(padrao);
            for (const dir of raizes) {
                if (!existsSync(dir))
                    continue;
                const achado = readdirSync(dir).find(n => rx.test(n));
                if (achado)
                    return { perfil, motivo: `${achado} em ${dir === raiz ? '.' : dir.slice(raiz.length + 1)}` };
            }
        }
    }
    return { perfil: perfis.at(-1), motivo: 'nada reconhecido' };
}
export const TETO_PADRAO_DE_ARQUIVOS = 30;
export function tetoDeArquivosDaEntrega(raiz) {
    const nada = { teto: TETO_PADRAO_DE_ARQUIVOS, declarado: false };
    validarArea(raiz, '.motor/perfil.json');
    const arquivo = join(raiz, '.motor', 'perfil.json');
    let conteudo;
    try { conteudo = readFileSync(arquivo, 'utf8'); }
    catch (e) {
        if (e?.code === 'ENOENT') return nada;
        throw new Error(`nao foi possivel ler perfil: ${e instanceof Error ? e.message : String(e)}`);
    }
    let cru;
    try { cru = JSON.parse(conteudo); }
    catch { throw new Error('perfil de entrega possui JSON invalido'); }
    if (!cru || typeof cru !== 'object' || Array.isArray(cru)) throw new Error('perfil de entrega invalido');
    if (!Object.hasOwn(cru, 'maxArquivosPorEntrega')) return nada;
    const v = cru.maxArquivosPorEntrega;
    if (v === true) return { teto: TETO_PADRAO_DE_ARQUIVOS, declarado: true };
    if (Number.isSafeInteger(v) && v > 0) return { teto: v, declarado: true };
    throw new Error('teto maxArquivosPorEntrega invalido no perfil');
}
export function resolverBinario(raiz, dir, candidatos) {
    validarArea(raiz, dir);
    for (const candidato of candidatos) {
        if (candidato.includes('/') || candidato.includes('\\')) {
            if (isAbsolute(candidato)) throw new Error('wrapper do perfil fora do repositório');
            validarArea(raiz, join(dir, candidato));
            if (existsSync(join(raiz, dir === '.' ? '' : dir, candidato)))
                return { binario: candidato, motivo: `wrapper do repositorio: ${candidato}` };
            continue;
        }
        for (const parte of (process.env.PATH ?? '').split(':')) {
            if (!parte)
                continue;
            try {
                accessSync(join(parte, candidato), constants.X_OK);
                return { binario: candidato, motivo: `${candidato} no PATH` };
            }
            catch { }
        }
    }
    return null;
}
function gerenteDePacote(dir) {
    for (const g of GERENTES)
        if (existsSync(join(dir, g.arquivo)))
            return g.binario;
    return 'npm';
}
function criteriosDeScripts(raiz, perfil, areas) {
    const criterios = [];
    const avisos = [];
    const candidatos = [...new Set(['.', ...areas])];
    for (const dir of candidatos) validarArea(raiz, join(dir, 'package.json'));
    const dirs = candidatos.filter(d => existsSync(join(raiz, d, 'package.json')));
    for (const dir of dirs) {
        const pkg = join(raiz, dir, 'package.json');
        if (!existsSync(pkg))
            continue;
        const scripts = (JSON.parse(readFileSync(pkg, 'utf8')).scripts ?? {});
        const gerente = gerenteDePacote(join(raiz, dir));
        const sufixo = dirs.length > 1 ? `-${dir.replace(/[^A-Za-z0-9_-]/g, '-')}` : '';
        for (const [kind, candidatos] of Object.entries(perfil.criterios.kinds ?? {})) {
            const script = candidatos.find(c => typeof scripts[c] === 'string');
            if (!script)
                continue;
            criterios.push({
                id: `${kind}${sufixo}`,
                descricao: `${gerente} run ${script} termina com exit=0`,
                obrigatorio: (perfil.criterios.obrigatorios ?? []).includes(kind),
                paralelo: podeParalelizar(kind, script),
                comando: { binario: gerente, argumentos: ['run', script], diretorio: dir, timeoutMs: 600000 },
            });
        }
    }
    if (!dirs.length)
        avisos.push('nenhum package.json na raiz nem nos diretorios tocados');
    if (!criterios.length)
        avisos.push('nenhum script de lint/typecheck/test/build encontrado');
    return { criterios, avisos };
}
export function criteriosDoPerfil(raiz, perfil, areas = [], arquivos = []) {
    for (const area of areas) validarArea(raiz, area);
    const fonte = perfil.criterios?.fonte ?? 'manual';
    if (fonte === 'codefox') {
        validarArea(raiz, '.codefox.yaml');
        const { criterios, shell, escopo, semBinario = [] } = criteriosDoCodefox(raiz, areas, arquivos);
        const avisos = [`escopo: ${escopo}`];
        if (shell.length)
            avisos.push(`tools que exigem shell (empacotadas em bash -lc): ${shell.join(', ')}`);
        const semRunner = criterios.filter(c => c.naoAplicavel);
        if (semRunner.length)
            avisos.push(`informativas por runner ausente: ${semRunner.map(c => c.id).join(', ')}`);
        if (semBinario.length)
            avisos.push(`SEM BINARIO no PATH (continuam obrigatorias e nascem inconclusivas: NAO aprovam): ${semBinario.join('; ')} — para dispensar, "obrigatorio": false + "naoAplicavel" + "substituiu" no plano (vai para o certificado)`);
        return { criterios, avisos };
    }
    if (fonte === 'npm-scripts')
        return criteriosDeScripts(raiz, perfil, areas);
    if (fonte === 'comandos') {
        const dir = areas[0] ?? '.';
        const criterios = [];
        const ausentes = [];
        const resolvidos = [];
        for (const c of perfil.criterios.comandos ?? []) {
            const diretorio = c.diretorio ?? dir;
            validarArea(raiz, diretorio);
            const escolhido = resolverBinario(raiz, diretorio, c.preferir ?? [c.binario]);
            if (!escolhido) {
                ausentes.push(`${c.id} (nenhum de: ${(c.preferir ?? [c.binario]).join(', ')})`);
                criterios.push({ id: c.id, descricao: `${(c.preferir ?? [c.binario]).join(' ou ')} ${c.argumentos.join(' ')}`, obrigatorio: c.obrigatorio !== false });
                continue;
            }
            resolvidos.push(`${c.id}: ${escolhido.motivo}`);
            criterios.push({
                id: c.id,
                descricao: `${escolhido.binario} ${c.argumentos.join(' ')} termina com exit=0`,
                obrigatorio: c.obrigatorio !== false,
                paralelo: podeParalelizar(c.id, `${escolhido.binario} ${c.argumentos.join(' ')}`),
                comando: { binario: escolhido.binario, argumentos: c.argumentos, diretorio, timeoutMs: c.timeoutMs ?? 600000 },
            });
        }
        const avisos = [`perfil ${perfil.id}: ${resolvidos.length} de ${criterios.length} criterio(s) com binario resolvido`];
        if (resolvidos.length)
            avisos.push(...resolvidos.map(r => `  ${r}`));
        if (ausentes.length)
            avisos.push(`SEM BINARIO neste checkout (nascem inconclusivos e NAO aprovam): ${ausentes.join('; ')}`);
        return { criterios, avisos };
    }
    return { criterios: [], avisos: ['perfil manual: escreva o criterio executavel a mao no plano'] };
}
