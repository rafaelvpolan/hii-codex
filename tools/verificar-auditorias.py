#!/usr/bin/env python3
"""Verifica relatórios gerados sem alterar o checkout ou presumir equivalência."""
import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
GERADORES = (
    ('node', 'tools/auditar-modulos.mjs', 'docs/auditoria-modulos.md'),
    ('node', 'tools/auditar-exports.mjs', 'docs/auditoria-exports.md'),
    (sys.executable, 'tools/auditar-testes.py', 'docs/auditoria-testes.md'),
    (sys.executable, 'tools/auditar-entradas.py', 'docs/referencias-historico.md'),
    (sys.executable, 'tools/auditar-casos-historicos.py', 'docs/casos-historicos.md'),
    (sys.executable, 'tools/auditar-interfaces.py', 'docs/interfaces-origem.md'),
    (sys.executable, 'tools/auditar-historico.py', 'docs/dependencias-historico.md'),
)


def verificar_inventario(origem: Path, matriz: str, pin: str = PIN) -> int:
    """Compara cada linha da matriz ao Git fixado; não infere cobertura funcional."""
    origem = origem.resolve()
    git = lambda *args: subprocess.check_output(['git', '-C', str(origem), *args])
    if git('rev-parse', 'HEAD').decode().strip() != pin:
        raise ValueError('origem fora do commit fixado')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--']).returncode:
        raise ValueError('origem possui alterações em arquivos versionados')
    arquivos = {x.decode('utf-8') for x in git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split(b'\0') if x}
    linhas = re.findall(r'^\| `([^`]+)` \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$', matriz, re.M)
    nomes = [linha[0] for linha in linhas]
    if len(nomes) != len(set(nomes)):
        raise ValueError('artefatos duplicados na matriz')
    faltam, extras = arquivos - set(nomes), set(nomes) - arquivos
    if faltam or extras:
        raise ValueError(f'inventário divergente: faltam={sorted(faltam)}; extras={sorted(extras)}')
    if any(not all(campo.strip() for campo in linha[1:]) for linha in linhas):
        raise ValueError('artefato sem destino, classificação ou ação')
    return len(arquivos)


def verificar(origem: Path) -> bool:
    total = verificar_inventario(origem, (ROOT / 'docs/auditoria-artefatos.md').read_text(encoding='utf8'))
    print(f'Inventário conferido contra o commit fixado: {total} artefatos.')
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
