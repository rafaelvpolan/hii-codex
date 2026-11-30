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
    ('node', 'tools/inventariar-casos.mjs', 'docs/inventario-casos.md'),
    ('node', 'tools/auditar-comandos-interfaces.mjs', 'docs/auditoria-comandos-interfaces.md'),
    (sys.executable, 'tools/auditar-configuracoes.py', 'docs/configuracoes-diff.md'),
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


def verificar_melhorias(historico: str, evidencias: str) -> int:
    """Exige uma classificação não vazia para cada identificador histórico."""
    ids_origem = [int(n) for n in re.findall(r'^#{2,4}\s+E-(\d+)\b', historico, re.M)]
    linhas = re.findall(r'^\| E-(\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$', evidencias, re.M)
    ids_destino = [int(x[0]) for x in linhas]
    if len(ids_origem) != len(set(ids_origem)) or len(ids_destino) != len(set(ids_destino)):
        raise ValueError('melhoria histórica duplicada')
    faltam, extras = set(ids_origem) - set(ids_destino), set(ids_destino) - set(ids_origem)
    if faltam or extras:
        raise ValueError(f'classificação histórica divergente: faltam={sorted(faltam)}; extras={sorted(extras)}')
    if any(not all(campo.strip() for campo in linha[1:]) for linha in linhas):
        raise ValueError('melhoria sem referência ou classificação')
    return len(ids_origem)


def verificar_referencias_melhorias(destino_testes: Path, evidencias: str, arquivos_origem: list[Path]) -> int:
    """Confere associações literais; não atesta execução ou cobertura dos testes."""
    mencoes = {}
    fontes = {}
    padrao_import = re.compile(r'''[\"'](?:\.\./)+(?:motor-core/)?lib/([A-Za-z0-9_-]+\.mjs)[\"']''')
    for arquivo in arquivos_origem:
        if arquivo.name in fontes: raise ValueError(f'nome de teste da origem duplicado: {arquivo.name}')
        conteudo = arquivo.read_text(encoding='utf8')
        fontes[arquivo.name] = set(padrao_import.findall(conteudo))
        for numero in set(re.findall(r'\bE-(\d+)\b', conteudo)):
            mencoes.setdefault(int(numero), set()).add(arquivo.name)
    linhas = re.findall(r'^\| E-(\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$', evidencias, re.M)
    for numero, origem, destino, _ in linhas:
        citados = re.findall(r'`([^`]+\.mjs)`', origem)
        if len(citados) != len(set(citados)) or set(citados) != mencoes.get(int(numero), set()):
            raise ValueError(f'referências de origem divergentes para E-{numero}')
        imports_origem = set().union(*(fontes[nome] for nome in citados))
        for nome, manual in re.findall(r'`([^`]+\.mjs)`( \(manual\))?', destino):
            arquivo = destino_testes / nome
            if Path(nome).name != nome or not arquivo.is_file():
                raise ValueError(f'teste de destino ausente para E-{numero}: {nome}')
            if not manual and not imports_origem.intersection(padrao_import.findall(arquivo.read_text(encoding='utf8'))):
                raise ValueError(f'associação sem import comum para E-{numero}: {nome}')
    return len(linhas)


def verificar(origem: Path) -> bool:
    total = verificar_inventario(origem, (ROOT / 'docs/auditoria-artefatos.md').read_text(encoding='utf8'))
    print(f'Inventário conferido contra o commit fixado: {total} artefatos.')
    historico = (origem / 'hii/ERROS.md').read_text(encoding='utf8')
    evidencias = (ROOT / 'docs/evidencias-historico.md').read_text(encoding='utf8')
    print(f'Classificações históricas verificadas: {verificar_melhorias(historico, evidencias)} melhorias.')
    versionados = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/test']).decode('utf8').split('\0')
    testes_origem = [origem / nome for nome in versionados if nome.endswith('.mjs')]
    print(f'Referências históricas conferidas: {verificar_referencias_melhorias(ROOT / "test", evidencias, testes_origem)} melhorias.')
    diferentes = []
    with tempfile.TemporaryDirectory(prefix='hii-auditoria-') as tmp:
        subprocess.run(['node', str(ROOT / 'tools/verificar-mapeamento-medicao.mjs'), '--origem', str(origem.resolve()), '--saida', str(Path(tmp) / 'medicao.txt')], cwd=ROOT, check=True)
        subprocess.run(['node', str(ROOT / 'tools/verificar-mapeamento-workflows.mjs'), '--origem', str(origem.resolve()), '--saida', str(Path(tmp) / 'workflows.txt')], cwd=ROOT, check=True)
        subprocess.run(['node', str(ROOT / 'tools/verificar-mapeamento-laco-aval.mjs'), '--origem', str(origem.resolve()), '--saida', str(Path(tmp) / 'laco-aval.txt')], cwd=ROOT, check=True)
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
