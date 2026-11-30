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
export const nenhumTesteRodou = saida => NENHUM_TESTE.test(String(saida ?? ''));
