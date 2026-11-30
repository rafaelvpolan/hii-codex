import { basename } from 'node:path';

const NAO_E_TESTE = /^(?:eslint|prettier|tsc|vue-tsc|biome|stylelint|ruff|black|flake8|mypy|phpstan|pint|knip|depcheck|golangci-lint)$/;
const PARECE_TESTE = /(?:^|[^a-z])(?:tests?|testes?|specs?|jest|vitest|mocha|ava|pytest|phpunit|pest|rspec|minitest)(?:[^a-z]|$)/i;
export function ehCriterioDeTeste(c) {
    if (!c?.comando?.binario)
        return false;
    const bin = basename(c.comando.binario);
    if (NAO_E_TESTE.test(bin))
        return false;
    if (/(?:^|[^a-z])(?:lint|typecheck|type-check|format|audit|build)(?:[^a-z]|$)/i.test(c.id) && !/test|spec/i.test(c.id))
        return false;
    const args = c.comando.argumentos ?? [];
    if (bin === 'node')
        return args.includes('--test');
    return PARECE_TESTE.test(`${c.id} ${bin} ${args.join(' ')}`);
}

const NENHUM_TESTE = /No tests found|No test files found|no tests ran|collected 0 items|must contain at least one test|ℹ tests 0\b|# tests 0\b/i;
export function nenhumTesteRodou(saida) {
    const texto = String(saida ?? '');
    if (NENHUM_TESTE.test(texto)) return true;
    // O reporter nativo Node informa sucesso quando todos os testes são skip/todo.
    // Só inferimos ausência de execução se o resumo inteiro for reconhecido.
    const contagens = {};
    for (const m of texto.matchAll(/^(?:ℹ|#)\s+(tests|pass|fail|cancelled|skipped|todo)\s+(\d+)\s*$/gm)) {
        if (m[1] in contagens) return false;
        contagens[m[1]] = Number(m[2]);
    }
    return ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'].every(k => Number.isSafeInteger(contagens[k])) &&
        contagens.tests > 0 && contagens.pass === 0 && contagens.fail === 0 && contagens.cancelled === 0 &&
        contagens.skipped + contagens.todo === contagens.tests;
}

// Alguns runners retornam sucesso com parte da suíte ignorada.
export function temTestesIgnorados(saida) {
    const texto = String(saida ?? '');
    return /^(?:ℹ|#)\s+(?:skipped|todo)\s+[1-9]\d*\s*$/mi.test(texto) ||
        /^\s*Tests?:[^\n]*\b[1-9]\d*\s+(?:skipped|todo)\b/mi.test(texto) ||
        /(?:^|\n)[^\n]*\b[1-9]\d*\s+skipped\b[^\n]*$/mi.test(texto);
}
