#!/usr/bin/env python3
"""Indexa associações textuais; não certifica cobertura nem executa testes."""
import argparse
import re
import subprocess
from collections import Counter
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent


def gerar(origem: Path) -> str:
    origem = origem.resolve()
    commit = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if commit != PIN:
        raise ValueError(f'origem não corresponde ao commit fixado: {commit}')
    limpo = subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/ERROS.md', 'hii/test'])
    if limpo.returncode != 0:
        raise ValueError('arquivos de histórico ou testes da origem possuem alterações locais')
    texto = (origem / 'hii' / 'ERROS.md').read_text(encoding='utf-8')
    ids = sorted({int(n) for n in re.findall(r'^#{2,4}\s+E-(\d+)\b', texto, re.M)})
    encontrados = {n: [] for n in ids}
    padrao_import = re.compile(r"[\"'](?:\.\./)+lib/([A-Za-z0-9_-]+\.mjs)[\"']")
    nomes = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/test'], text=True).split('\0')
    for nome in sorted(n for n in nomes if n.endswith('.mjs')):
        arquivo = origem / nome
        conteudo = arquivo.read_text(encoding='utf-8')
        marcados = {int(n) for n in re.findall(r'\bE-(\d+)\b', conteudo)}
        imports = sorted(set(padrao_import.findall(conteudo)))
        ausentes = [m for m in imports if not (ROOT / 'motor-core' / 'lib' / m).is_file()]
        for n in marcados & encontrados.keys():
            encontrados[n].append((arquivo.name, ausentes))
    contagens = Counter()
    linhas = [
        '# Dependências identificadas dos testes históricos', '',
        f'Origem: `{PIN}`. Gerado por `python3 tools/auditar-historico.py --origem <checkout> --saida docs/dependencias-historico.md`.', '',
        'A associação usa menção textual ao ID em cada arquivo de teste e imports diretos de `../lib/`. Um arquivo pode conter vários casos e dependências que não se aplicam a todos. Imports indiretos, testes sem ID e testes dinâmicos podem não aparecer. **Nenhuma categoria comprova equivalência, falha ou sucesso do caso.**', '',
        '| ID | Classificação da evidência textual | Testes de origem | Módulos importados ausentes no destino |',
        '| --- | --- | --- | --- |',
    ]
    for n in ids:
        refs = encontrados[n]
        ausentes = sorted({m for _, modulos in refs for m in modulos})
        categoria = ('Sem teste com ID identificado' if not refs else
                     'Import ausente em teste associado' if ausentes else
                     'Imports diretos identificados no destino')
        contagens[categoria] += 1
        nomes = ', '.join(f'`{nome}`' for nome, _ in refs) or '—'
        mods = ', '.join(f'`{m}`' for m in ausentes) or '—'
        linhas.append(f'| E-{n} | {categoria} | {nomes} | {mods} |')
    linhas.extend(['', f'Total: {len(ids)} entradas. ' + '; '.join(f'{k}: {v}' for k, v in sorted(contagens.items())) + '.', ''])
    return '\n'.join(linhas)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', required=True, type=Path)
    p.add_argument('--saida', required=True, type=Path)
    args = p.parse_args()
    saida = gerar(args.origem)
    args.saida.write_text(saida, encoding='utf-8')
    print(saida.splitlines()[-1])


if __name__ == '__main__':
    main()
