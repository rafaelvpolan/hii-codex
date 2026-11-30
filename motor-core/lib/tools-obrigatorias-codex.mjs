// Verificadores derivados dos arquivos previstos ou do diff real.
import { detectarPerfil, criteriosDoPerfil, lerPerfis } from './perfil.mjs';
import { assinaturaDeCobertura, avaliarCoberturaDeTools } from './derivados.mjs';
import { runGit } from './git.mjs';
import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { abrirIsolamento, limparIsolamento } from './isolamento.mjs';

// Inspeciona também projetos aninhados; o primeiro nível isolado perde
// manifestos como apps/web/package.json quando o diff toca apps/web/src/x.
function areasDosArquivos(arquivos) {
    const areas = new Set();
    for (const arquivo of arquivos) {
        if (typeof arquivo !== 'string' || !arquivo || arquivo.startsWith('/') || arquivo.includes('\\') || arquivo.split('/').some(p => !p || p === '.' || p === '..')) throw new Error('arquivo inválido para derivar verificadores');
        const partes = arquivo.split('/');
        for (let i = 1; i < partes.length; i++) areas.add(partes.slice(0, i).join('/'));
    }
    return [...areas].sort();
}

export function toolsParaArquivos(raiz, arquivos, criterios) {
    if (!Array.isArray(arquivos) || !Array.isArray(criterios)) throw new Error('arquivos ou critérios inválidos');
    if (!arquivos.length) return { perfil: null, fontePerfil: null, derivadas: [], faltando: [], substituidas: [] };
    for (const parte of ['.motor', '.motor/perfil.json']) {
        try { if (lstatSync(join(raiz, parte)).isSymbolicLink()) throw new Error(`perfil não pode atravessar link simbólico: ${parte}`); }
        catch (erro) { if (erro.code !== 'ENOENT') throw erro; }
    }
    const areas = areasDosArquivos(arquivos), { perfil } = detectarPerfil(raiz, areas);
    let derivadas;
    let projetos = [];
    if (existsSync(join(raiz, '.motor', 'perfil.json')) || perfil.criterios?.fonte === 'codefox') {
        // Configuração explícita e Codefox definem um perfil global.
        derivadas = criteriosDoPerfil(raiz, perfil, areas, arquivos).criterios;
        projetos = [{ diretorio: '.', perfil: perfil.id ?? 'sem-id' }];
    } else {
        const perfis = lerPerfis();
        for (const dir of ['.', ...areas]) {
            const caminho = join(raiz, dir);
            if (!existsSync(caminho)) continue;
            const nomes = readdirSync(caminho);
            const escolhido = perfis.find(p => (p.quando ?? []).some(padrao => {
                const rx = new RegExp(padrao);
                return nomes.some(nome => rx.test(nome));
            }));
            if (escolhido) projetos.push({ diretorio: dir, perfil: escolhido.id, definicao: escolhido });
        }
        derivadas = [];
        const gruposNpm = new Set();
        for (const projeto of projetos) {
            const p = projeto.definicao;
            if (p.criterios?.fonte === 'npm-scripts') {
                if (gruposNpm.has(p.id)) continue;
                gruposNpm.add(p.id);
                derivadas.push(...criteriosDoPerfil(raiz, p, areas, arquivos).criterios);
            } else {
                derivadas.push(...criteriosDoPerfil(raiz, p, projeto.diretorio === '.' ? [] : [projeto.diretorio], arquivos).criterios);
            }
        }
        if (!projetos.length) derivadas = criteriosDoPerfil(raiz, perfil, areas, arquivos).criterios;
        projetos = projetos.map(({ diretorio, perfil: id }) => ({ diretorio, perfil: id }));
    }
    const cobertura = avaliarCoberturaDeTools(derivadas, criterios);
    // O mesmo ID em dois projetos não identifica unicamente uma substituição.
    const contagem = new Map();
    for (const c of derivadas.filter(c => c.obrigatorio)) contagem.set(c.id, (contagem.get(c.id) ?? 0) + 1);
    const ambiguas = cobertura.substituidas.filter(x => contagem.get(x.derivada.id) > 1);
    cobertura.substituidas = cobertura.substituidas.filter(x => contagem.get(x.derivada.id) === 1);
    cobertura.faltando.push(...ambiguas.map(x => x.derivada));
    const chave = c => ({ id: c.id, assinatura: assinaturaDeCobertura(c) });
    return { perfil: perfil.id ?? 'sem-id', fontePerfil: perfil.criterios?.fonte ?? 'manual', projetos, derivadas: derivadas.filter(c => c.obrigatorio).map(chave),
        faltando: cobertura.faltando.map(chave), substituidas: cobertura.substituidas.map(x => ({ ...chave(x.derivada), criterio: x.criterio.id, motivo: x.motivo })) };
}

export async function toolsDoDiff(raiz, base, arvore, criterios) {
    if (![base, arvore].every(x => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(x ?? '')))) throw new Error('base ou árvore inválida para derivar verificadores');
    const diff = await runGit(raiz, ['diff', '--name-only', '-z', '--no-renames', base, arvore, '--']);
    if (diff.err) throw new Error('não foi possível ler o diff para derivar verificadores');
    const arquivos = diff.stdout.split('\0').filter(Boolean);
    const configuracoesAlteradas = arquivos.filter(a => /(?:^|\/)(?:deno\.jsonc?|global\.json|[^/]+\.(?:sln|csproj|fsproj)|settings\.gradle(?:\.kts)?|build\.zig|gleam\.toml|Makefile|\.ruby-version|artisan|package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.(?:json|lock)|pyproject\.toml|requirements(?:-[^/]*)?\.txt|go\.(?:mod|sum)|Cargo\.(?:toml|lock)|Gemfile(?:\.lock)?|pom\.xml|build\.gradle(?:\.kts)?|mix\.(?:exs|lock)|pubspec\.(?:yaml|lock)|Package\.swift|\.codefox\.ya?ml|\.motor\/perfil\.json)$/i.test(a));
    const atual = toolsParaArquivos(raiz, arquivos, criterios);
    // O diagnóstico da base é isolado em worktree de commit ou árvore imutável. Mesmo
    // comandos iguais podem ter semântica diferente após alterar scripts ou
    // dependências; portanto, isso ainda não libera configurações alteradas.
    let perfilBase = null;
    if (configuracoesAlteradas.length) {
        const tipo = await runGit(raiz, ['cat-file', '-t', base]);
        if (tipo.err || !['commit', 'tree'].includes(tipo.stdout.trim())) throw new Error('base para comparação de perfis precisa ser commit ou árvore');
        let ancora = base;
        if (tipo.stdout.trim() === 'tree') {
            const identidade = { GIT_AUTHOR_NAME:'motor', GIT_AUTHOR_EMAIL:'motor@local', GIT_COMMITTER_NAME:'motor', GIT_COMMITTER_EMAIL:'motor@local' };
            const criado = await runGit(raiz, ['-c', 'commit.gpgsign=false', 'commit-tree', base, '-m', 'âncora temporária para perfil da base'], identidade);
            if (criado.err || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(criado.stdout.trim())) throw new Error('não foi possível ancorar árvore da base');
            ancora = criado.stdout.trim();
        }
        const isolamento = await abrirIsolamento(raiz, `perfil-${randomUUID()}`, ['base'], ancora);
        try { perfilBase = toolsParaArquivos(isolamento.postos[0].dir, arquivos, criterios); }
        finally { await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
    }
    return { ...atual, arquivos, configuracoesAlteradas, perfilBase };
}

// Uma mudança declarada no plano assinado não prova equivalência semântica.
// A evidência preliminar só admite a mudança com justificativa e comandos
// obrigatórios identificados e planejados nas duas árvores, sem dispensas.
export function avaliarMudancasConfiguracao(tools, plano) {
    if (!tools || !Array.isArray(tools.configuracoesAlteradas) || !Array.isArray(tools.faltando) || !Array.isArray(tools.substituidas)) return { ok:false, motivos:['diagnóstico de ferramentas inválido'] };
    const arquivos = tools.configuracoesAlteradas;
    if (!arquivos.length) return { ok:true, motivos:[] };
    const declaradas = Array.isArray(plano?.alteracoesConfiguracao) ? plano.alteracoesConfiguracao : [];
    const motivos = [];
    for (const arquivo of arquivos) {
        const itens = declaradas.filter(x => x?.arquivo === arquivo && typeof x.motivo === 'string' && x.motivo.trim().length >= 12);
        if (itens.length !== 1 || !plano.microtasks?.some(m => m.escopo !== 'read-only' && m.arquivos?.includes(arquivo))) motivos.push(`configuração não prevista e justificada: ${arquivo}`);
    }
    for (const [nome, p] of [['base', tools.perfilBase], ['atual', tools]]) {
        if (!p || p.fontePerfil === 'manual' || !Array.isArray(p.derivadas) || !p.derivadas.length || !Array.isArray(p.faltando) || p.faltando.length || !Array.isArray(p.substituidas) || p.substituidas.length) motivos.push(`verificadores da ${nome} ausentes, não planejados ou dispensados`);
    }
    return { ok: motivos.length === 0, motivos };
}
