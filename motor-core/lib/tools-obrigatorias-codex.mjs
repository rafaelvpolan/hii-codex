// Verificadores derivados dos arquivos previstos ou do diff real.
import { areasDoDiff } from './esqueleto.mjs';
import { detectarPerfil, criteriosDoPerfil } from './perfil.mjs';
import { assinaturaDeCobertura, avaliarCoberturaDeTools } from './derivados.mjs';
import { runGit } from './git.mjs';
import { lstatSync } from 'node:fs';
import { join } from 'node:path';

export function toolsParaArquivos(raiz, arquivos, criterios) {
    if (!Array.isArray(arquivos) || !Array.isArray(criterios)) throw new Error('arquivos ou critérios inválidos');
    if (!arquivos.length) return { perfil: null, fontePerfil: null, derivadas: [], faltando: [], substituidas: [] };
    for (const parte of ['.motor', '.motor/perfil.json']) {
        try { if (lstatSync(join(raiz, parte)).isSymbolicLink()) throw new Error(`perfil não pode atravessar link simbólico: ${parte}`); }
        catch (erro) { if (erro.code !== 'ENOENT') throw erro; }
    }
    const areas = areasDoDiff(arquivos), { perfil } = detectarPerfil(raiz, areas);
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
    return { ...toolsParaArquivos(raiz, arquivos, criterios), arquivos, configuracoesAlteradas };
}
