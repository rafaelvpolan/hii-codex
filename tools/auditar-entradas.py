#!/usr/bin/env python3
"""Indexa referências explícitas por entrada do histórico, sem reproduzir conteúdo da origem."""
import argparse
import hashlib
import re
import subprocess
from collections import Counter
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
URL = f'https://github.com/rafaelvpolan/hii-claude/blob/{PIN}/hii/ERROS.md'


def gerar(origem: Path) -> str:
    origem = origem.resolve()
    sha = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if sha != PIN:
        raise ValueError('origem não corresponde ao commit fixado')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/ERROS.md', 'hii/lib', 'hii/test']).returncode:
        raise ValueError('histórico, módulos ou testes da origem possuem alterações locais')
    arquivos = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/lib', 'hii/test'], text=True).split('\0')
    modulos = sorted(Path(x).name for x in arquivos if x.startswith('hii/lib/') and x.endswith('.mjs'))
    testes = [x for x in arquivos if x.startswith('hii/test/') and x.endswith('.mjs')]
    mencoes = {}
    for t in testes:
        conteudo = (origem / t).read_text(encoding='utf-8')
        for n in set(int(x) for x in re.findall(r'\bE-(\d+)\b', conteudo)):
            mencoes.setdefault(n, set()).add(Path(t).name)
    texto = (origem / 'hii/ERROS.md').read_text(encoding='utf-8')
    titulos = list(re.finditer(r'^#{2,4}\s+E-(\d+)\b.*$', texto, re.M))
    conhecidos = re.compile(r'(?<![\w.-])(' + '|'.join(re.escape(m) for m in modulos) + r')(?![\w.-])')
    digest = hashlib.sha256()
    for modulo in modulos:
        alvo = ROOT / 'motor-core/lib' / modulo
        digest.update(modulo.encode('utf-8') + b'\0')
        digest.update(hashlib.sha256(alvo.read_bytes()).digest() if alvo.is_file() else b'ausente')
    saida = ['# Referências explícitas das entradas históricas', '',
        f'Origem: `{PIN}`. Impressão dos módulos públicos: `{digest.hexdigest()}`. Geração: `python3 tools/auditar-entradas.py --origem <checkout> --saida docs/referencias-historico.md`.', '',
        'Cada linha aponta ao registro original sem copiar seu conteúdo. Módulos são nomes literais mencionados na própria seção; testes são arquivos que mencionam o ID em qualquer lugar. Essas associações podem omitir dependências e conter referências indiretas ou históricas. Arquivo presente não comprova equivalência funcional. Consulte a origem e os testes antes de classificar uma melhoria como portada.', '',
        '| Entrada na origem | Módulos citados | Ausentes no núcleo público | Testes de origem que mencionam o ID |',
        '| --- | --- | --- | --- |']
    contagem = Counter()
    vistos = set()
    for indice, titulo in enumerate(titulos):
        n = int(titulo.group(1))
        if n in vistos:
            raise ValueError(f'identificador duplicado no histórico: E-{n}')
        vistos.add(n)
        fim = titulos[indice + 1].start() if indice + 1 < len(titulos) else len(texto)
        trecho = texto[titulo.start():fim]
        nomes = sorted(set(conhecidos.findall(trecho)))
        ausentes = [m for m in nomes if not (ROOT / 'motor-core/lib' / m).is_file()]
        linha = texto.count('\n', 0, titulo.start()) + 1
        if nomes: contagem['com módulo citado'] += 1
        if ausentes: contagem['com módulo citado ausente'] += 1
        if n in mencoes: contagem['com teste que menciona ID'] += 1
        fmt = lambda xs: ', '.join(f'`{x}`' for x in xs) if xs else '—'
        saida.append(f'| [E-{n}]({URL}#L{linha}) | {fmt(nomes)} | {fmt(ausentes)} | {fmt(sorted(mencoes.get(n, [])))} |')
    saida.extend(['', f'Total: {len(vistos)} entradas; ' + '; '.join(f'{k}: {v}' for k,v in sorted(contagem.items())) + '.', ''])
    return '\n'.join(saida)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', type=Path, required=True)
    p.add_argument('--saida', type=Path, required=True)
    args = p.parse_args()
    resultado = gerar(args.origem)
    args.saida.write_text(resultado, encoding='utf-8')
    print(next(l for l in resultado.splitlines() if l.startswith('Total:')))


if __name__ == '__main__':
    main()
