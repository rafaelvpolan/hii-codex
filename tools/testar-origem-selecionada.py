#!/usr/bin/env python3
"""Executa subconjunto explícito de testes da origem contra o núcleo publicado."""
import argparse
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
TESTES = {
    'fatia04-e265.test.mjs': 5, 'fatia05-e266.test.mjs': 2, 'fatia05-e267.test.mjs': 3,
    'fatia06-e268.test.mjs': 2, 'fatia06-e269.test.mjs': 4, 'fatia09-e275.test.mjs': 2,
    'base-empilhada.test.mjs': 4, 'revisao-humana.test.mjs': 5,
}
FIXTURES = (
    'e265-desenhar-passada3.md', 'e265-desenhar-passada4.md',
    'e262-desenhar-passada3.md', 'e267-desenhar-passada4.md',
)


def resultado_completo(texto: str, esperados: int) -> bool:
    """Exige todos os contadores e rejeita contadores duplicados, pulos e testes ausentes."""
    resultados = re.findall(r'^ℹ (tests|pass|fail|cancelled|skipped|todo) (\d+)$', texto, re.M)
    valores = {}
    for nome, valor in resultados:
        if nome in valores:
            return False
        valores[nome] = int(valor)
    return valores == {'tests': esperados, 'pass': esperados, 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}


def executar(origem: Path) -> bool:
    origem = origem.resolve()
    commit = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if commit != PIN:
        raise ValueError(f'origem não corresponde ao commit fixado: {commit}')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/test']).returncode:
        raise ValueError('testes da origem possuem alterações locais')
    src = origem / 'hii' / 'test'
    env = {k: v for k, v in os.environ.items() if not re.search(r'^(?:MOTOR_|HII_CODEX_|CODEX_|GIT_|XDG_|NODE_OPTIONS$|NODE_PATH$)|TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY', k, re.I)}
    env['HII_CODEX_BIN'] = '/usr/bin/false'
    env['GIT_CONFIG_NOSYSTEM'] = '1'
    env['GIT_CONFIG_GLOBAL'] = os.devnull
    sucesso = True
    with tempfile.TemporaryDirectory(prefix='hii-testes-origem-') as temporario:
        tmp = Path(temporario)
        (tmp / 'test' / 'fixtures').mkdir(parents=True)
        for nome in ('tmp', 'home', 'motor', 'codex'):
            (tmp / nome).mkdir()
        env.update(HOME=str(tmp / 'home'), CODEX_HOME=str(tmp / 'codex'), MOTOR_HOME=str(tmp / 'motor'), TMPDIR=str(tmp / 'tmp'), TMP=str(tmp / 'tmp'), TEMP=str(tmp / 'tmp'))
        (tmp / 'lib').symlink_to(ROOT / 'motor-core' / 'lib', target_is_directory=True)
        for nome in TESTES:
            shutil.copyfile(src / nome, tmp / 'test' / nome)
        for nome in FIXTURES:
            shutil.copyfile(src / 'fixtures' / nome, tmp / 'test' / 'fixtures' / nome)
        for nome in TESTES:
            try:
                r = subprocess.run(
                    ['node', '--test', '--test-reporter=spec', '--test-timeout=20000', str(tmp / 'test' / nome)],
                    env=env, capture_output=True, text=True, timeout=30,
                )
            except subprocess.TimeoutExpired:
                print(f'{nome}: tempo esgotado')
                sucesso = False
                continue
            resumo = [linha for linha in r.stdout.splitlines() if linha.startswith(('ℹ tests ', 'ℹ pass ', 'ℹ fail ', 'ℹ skipped '))]
            print(f"{nome}: status={r.returncode}; " + ('; '.join(resumo) or 'sem resumo'))
            if r.returncode != 0 or not resultado_completo(r.stdout, TESTES[nome]):
                print(f'{nome}: contagem incompleta, inesperada ou testes pulados')
                sucesso = False
    return sucesso


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', required=True, type=Path)
    args = p.parse_args()
    if not executar(args.origem):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
