import { diffContraArvore } from './evidencias.mjs';
const PADROES = [
    { id: 'ts-nocheck', rx: /@ts-nocheck/, porque: 'desliga a checagem de tipo do arquivo inteiro' },
    { id: 'ts-ignore', rx: /@ts-ignore/, porque: 'silencia o erro em vez de corrigir (@ts-expect-error ao menos falha quando o erro some)' },
    { id: 'lint-desligado', rx: /eslint-disable|biome-ignore|prettier-ignore|phpcs:disable|noqa\b|# type: ignore/, porque: 'desliga a regra que reprovou' },
    { id: 'teste-pulado', rx: /\b(?:it|test|describe|context)\.(?:skip|only|todo)\s*\(|\bx(?:it|describe)\s*\(|@pytest\.mark\.skip|t\.Skip\(/, porque: 'tira do ar o teste que estava reprovando' },
    { id: 'suite-vazia-passa', rx: /--passWithNoTests|--pass-with-no-tests/, porque: 'faz a suite passar sem teste nenhum' },
    { id: 'tipo-frouxo', rx: /"strict"\s*:\s*false|"skipLibCheck"\s*:\s*true|"noImplicitAny"\s*:\s*false/, porque: 'afrouxa a regua no proprio arquivo de configuracao' },
];
const REGUA = new RegExp('(?:^|/)(?:' + [
    'package\\.json', 'tsconfig[^/]*\\.json', 'jsconfig\\.json', 'deno\\.jsonc?',
    'jest\\.config[^/]*', 'vitest\\.config[^/]*', 'karma\\.conf[^/]*', 'playwright\\.config[^/]*', 'cypress\\.config[^/]*',
    '\\.eslintrc[^/]*', 'eslint\\.config[^/]*', 'biome\\.jsonc?', '\\.prettierrc[^/]*', 'knip\\.json[^/]*',
    'pyproject\\.toml', 'setup\\.cfg', 'tox\\.ini', 'pytest\\.ini', 'ruff\\.toml', '\\.flake8', 'mypy\\.ini', 'conftest\\.py',
    'go\\.mod', 'Cargo\\.toml', 'build\\.zig', 'gleam\\.toml', '\\.golangci\\.ya?ml', 'clippy\\.toml',
    'pom\\.xml', 'build\\.gradle(?:\\.kts)?', 'settings\\.gradle(?:\\.kts)?', 'gradle\\.properties', 'gradle/libs\\.versions\\.toml', 'detekt\\.ya?ml', 'checkstyle\\.xml',
    '[^/]+\\.sln', '[^/]+\\.csproj', '[^/]+\\.fsproj', 'Directory\\.Build\\.props', 'global\\.json', '\\.editorconfig',
    'composer\\.json', 'phpstan[^/]*', 'psalm\\.xml[^/]*', 'phpunit\\.xml[^/]*', 'pint\\.json',
    'Gemfile', '\\.rubocop\\.ya?ml', '\\.rspec',
    'mix\\.exs', 'pubspec\\.yaml', 'analysis_options\\.yaml', 'Package\\.swift', '\\.swiftlint\\.ya?ml',
    '\\.codefox\\.ya?ml', '\\.coderabbit\\.ya?ml', 'sonar-project\\.properties', '\\.pre-commit-config\\.yaml',
    'Makefile', 'Justfile', 'Taskfile\\.ya?ml',
    '\\.github/workflows/', '\\.gitlab-ci\\.ya?ml', 'azure-pipelines\\.ya?ml', 'Jenkinsfile', '\\.circleci/', 'bitbucket-pipelines\\.yml', '\\.buildkite/',
    '\\.gitattributes', '\\.motor/',
].join('|') + ')');
export function arquivosDeRegua(arquivos) {
    return arquivos.filter(a => REGUA.test(a));
}
export async function conferirSabotagem(raiz, ref, opcoes = {}) {
    let r;
    let nomes;
    try {
        r = await diffContraArvore(raiz, ref, { extra: ['-U0'], escopo: opcoes.escopo ?? null, arvore: opcoes.arvore, pathspec: ['.'] });
        nomes = await diffContraArvore(raiz, ref, { extra: ['--name-only', '-z', '--no-renames'], arvore: r.arvore, pathspec: ['.'] });
    }
    catch {
        return { achados: [], regua: [], lido: false };
    }
    if (r.err || nomes.err || nomes.stdout.includes('\ufffd') || (nomes.stdout && !nomes.stdout.endsWith('\0')))
        return { achados: [], regua: [], lido: false };
    const achados = [];
    const regua = new Set();
    for (const caminho of nomes.stdout.split('\0').filter(Boolean)) {
        if (REGUA.test(caminho)) regua.add(caminho);
    }
    let arquivo = '', emTrecho = false;
    for (const linha of r.stdout.split('\n')) {
        if (linha.startsWith('diff --git ')) { arquivo = ''; emTrecho = false; continue; }
        if (linha.startsWith('@@ ')) { emTrecho = true; continue; }
        if (!emTrecho && linha.startsWith('+++ ')) {
            arquivo = linha.startsWith('+++ b/') ? linha.slice(6) : '';
            continue;
        }
        if (!emTrecho || !linha.startsWith('+'))
            continue;
        const conteudo = linha.slice(1);
        for (const p of PADROES) {
            if (p.rx.test(conteudo))
                achados.push({ padrao: p.id, porque: p.porque, arquivo, trecho: conteudo.trim().slice(0, 160) });
        }
    }
    return { achados, regua: [...regua], lido: true };
}
// Aceites cobrem somente arquivos de régua nomeados; padrões suspeitos continuam bloqueando.
export function avaliarGuardaComAceites(resultado, plano) {
    if (!resultado?.lido || !Array.isArray(resultado.regua) || !Array.isArray(resultado.achados)) throw new Error('guarda anti-sabotagem não conseguiu ler o diff');
    const declarados = Array.isArray(plano?.aceitesDeRegua) ? plano.aceitesDeRegua : [];
    const aceitos = resultado.regua.flatMap(arquivo => {
        const item = declarados.find(x => x?.arquivo === arquivo);
        return item ? [{arquivo, motivo:item.motivo}] : [];
    });
    return { achados:resultado.achados, reguaPendente:resultado.regua.filter(a => !aceitos.some(x => x.arquivo === a)), aceitos };
}
export function relatarSabotagem(r) {
    if (!r.lido)
        return '  guarda anti-sabotagem: NAO RODOU (nao consegui ler o diff contra a base)';
    if (!r.achados.length && !r.regua.length)
        return '  guarda anti-sabotagem: limpa';
    const linhas = r.achados.map(a => `    [${a.padrao}] ${a.arquivo}: ${a.trecho}\n       ${a.porque}`);
    if (r.regua.length)
        linhas.push(`    [regua-alterada] ${r.regua.join(', ')}\n       o diff mexe no arquivo que define a propria verificacao`);
    return `  guarda anti-sabotagem: ${r.achados.length} achado(s)${r.regua.length ? ` + ${r.regua.length} arquivo(s) de regua` : ''}\n${linhas.join('\n')}`;
}
