#!/usr/bin/env python3
"""Executa subconjunto explícito de testes da origem contra o núcleo publicado."""
import argparse
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
TESTES = (
    'fatia04-e265.test.mjs', 'fatia05-e266.test.mjs', 'fatia05-e267.test.mjs',
    'fatia06-e268.test.mjs', 'fatia06-e269.test.mjs', 'fatia09-e275.test.mjs',
    'base-empilhada.test.mjs', 'revisao-humana.test.mjs',
)
FIXTURES = (
    'e265-desenhar-passada3.md', 'e265-desenhar-passada4.md',
    'e262-desenhar-passada3.md', 'e267-desenhar-passada4.md',
)


def executar(origem: Path) -> bool:
    origem = origem.resolve()
    commit = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if commit != PIN:
        raise ValueError(f'origem não corresponde ao commit fixado: {commit}')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/test']).returncode:
        raise ValueError('testes da origem possuem alterações locais')
    src = origem / 'hii' / 'test'
    env = {k: v for k, v in os.environ.items() if not k.startswith(('MOTOR_', 'HII_CODEX_'))}
    env['HII_CODEX_BIN'] = '/usr/bin/false'
    env['GIT_CONFIG_NOSYSTEM'] = '1'
    env['GIT_CONFIG_GLOBAL'] = '/dev/null'
    sucesso = True
    with tempfile.TemporaryDirectory(prefix='hii-testes-origem-') as temporario:
        tmp = Path(temporario)
        (tmp / 'test' / 'fixtures').mkdir(parents=True)
        (tmp / 'tmp').mkdir()
        env['TMPDIR'] = str(tmp / 'tmp')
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
            if r.returncode != 0 or not resumo:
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
