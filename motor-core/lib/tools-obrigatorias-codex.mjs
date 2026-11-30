// Verificadores derivados dos arquivos previstos ou do diff real.
import { detectarPerfil, criteriosDoPerfil } from './perfil.mjs';
import { assinaturaDeCobertura, avaliarCoberturaDeTools } from './derivados.mjs';
import { runGit } from './git.mjs';
import { lstatSync } from 'node:fs';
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
    const { criterios: derivadas } = criteriosDoPerfil(raiz, perfil, areas, arquivos);
    const cobertura = avaliarCoberturaDeTools(derivadas, criterios);
    const chave = c => ({ id: c.id, assinatura: assinaturaDeCobertura(c) });
    return { perfil: perfil.id ?? 'sem-id', fontePerfil: perfil.criterios?.fonte ?? 'manual', derivadas: derivadas.filter(c => c.obrigatorio).map(chave),
        faltando: cobertura.faltando.map(chave), substituidas: cobertura.substituidas.map(x => ({ ...chave(x.derivada), criterio: x.criterio.id, motivo: x.motivo })) };
}

export async function toolsDoDiff(raiz, base, arvore, criterios) {
    if (![base, arvore].every(x => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(String(x ?? '')))) throw new Error('base ou árvore inválida para derivar verificadores');
    const diff = await runGit(raiz, ['diff', '--name-only', '-z', '--no-renames', base, arvore, '--']);
    if (diff.err) throw new Error('não foi possível ler o diff para derivar verificadores');
    const arquivos = diff.stdout.split('\0').filter(Boolean);
    const configuracoesAlteradas = arquivos.filter(a => /(?:^|\/)(?:deno\.jsonc?|global\.json|[^/]+\.(?:sln|csproj|fsproj)|settings\.gradle(?:\.kts)?|build\.zig|gleam\.toml|Makefile|\.ruby-version|artisan|package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.(?:json|lock)|pyproject\.toml|requirements(?:-[^/]*)?\.txt|go\.(?:mod|sum)|Cargo\.(?:toml|lock)|Gemfile(?:\.lock)?|pom\.xml|build\.gradle(?:\.kts)?|mix\.(?:exs|lock)|pubspec\.(?:yaml|lock)|Package\.swift|\.codefox\.ya?ml|\.motor\/perfil\.json)$/i.test(a));
    const atual = toolsParaArquivos(raiz, arquivos, criterios);
    // O diagnóstico da base é isolado em worktree do commit imutável. Mesmo
    // comandos iguais podem ter semântica diferente após alterar scripts ou
    // dependências; portanto, isso ainda não libera configurações alteradas.
    let perfilBase = null;
    if (configuracoesAlteradas.length) {
        const tipo = await runGit(raiz, ['cat-file', '-t', base]);
        if (tipo.err || tipo.stdout.trim() !== 'commit') throw new Error('base para comparação de perfis precisa ser commit');
        const isolamento = await abrirIsolamento(raiz, `perfil-${randomUUID()}`, ['base'], base);
        try { perfilBase = toolsParaArquivos(isolamento.postos[0].dir, arquivos, criterios); }
        finally { await limparIsolamento(raiz, [...isolamento.postos, isolamento.consolidacao]); }
    }
    return { ...atual, arquivos, configuracoesAlteradas, perfilBase };
}
