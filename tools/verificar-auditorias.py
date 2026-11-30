#!/usr/bin/env python3
"""Verifica relatórios gerados sem alterar o checkout ou presumir equivalência."""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GERADORES = (
    ('node', 'tools/auditar-modulos.mjs', 'docs/auditoria-modulos.md'),
    ('node', 'tools/auditar-exports.mjs', 'docs/auditoria-exports.md'),
    (sys.executable, 'tools/auditar-testes.py', 'docs/auditoria-testes.md'),
    (sys.executable, 'tools/auditar-entradas.py', 'docs/referencias-historico.md'),
    (sys.executable, 'tools/auditar-casos-historicos.py', 'docs/casos-historicos.md'),
    (sys.executable, 'tools/auditar-interfaces.py', 'docs/interfaces-origem.md'),
    (sys.executable, 'tools/auditar-historico.py', 'docs/dependencias-historico.md'),
)


def verificar(origem: Path) -> bool:
    diferentes = []
    with tempfile.TemporaryDirectory(prefix='hii-auditoria-') as tmp:
        for executavel, script, destino in GERADORES:
            saida = Path(tmp) / Path(destino).name
            subprocess.run([executavel, str(ROOT / script), '--origem', str(origem.resolve()), '--saida', str(saida)], cwd=ROOT, check=True)
            if saida.read_bytes() != (ROOT / destino).read_bytes():
                diferentes.append(destino)
    subprocess.run([sys.executable, str(ROOT / 'tools/sincronizar-matriz.py'), '--verificar'], cwd=ROOT, check=True)
    if diferentes:
        print('Relatórios desatualizados: ' + ', '.join(diferentes), file=sys.stderr)
        return False
    print('Relatórios reproduzíveis; a comparação não comprova equivalência funcional.')
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origem', required=True, type=Path)
    args = parser.parse_args()
    if not verificar(args.origem):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
