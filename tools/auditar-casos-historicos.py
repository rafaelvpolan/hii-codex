#!/usr/bin/env python3
"""Cruza títulos literais de casos históricos e testes locais, sem alegar execução."""
import argparse
import hashlib
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
TITULO = re.compile(r"^\s*(?:test|it)\s*\(\s*(['\"])([^\n]*?)\1", re.M)
ID = re.compile(r'\bE-0*(\d+)\b', re.I)
CABECALHO = re.compile(r'^#{2,4}\s+E-(\d+)\b', re.M)


def titulos_de_casos(texto):
    """Só títulos estáticos; não infere corpo, skips dinâmicos nem resultado."""
    for caso in TITULO.finditer(texto):
        linha = texto.count('\n', 0, caso.start()) + 1
        for n in sorted({int(m.group(1)) for m in ID.finditer(caso.group(2))}):
            yield n, linha


def gerar(origem):
    origem = origem.resolve()
    sha = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if sha != PIN:
        raise ValueError('origem não corresponde ao commit fixado')
    paths = ['hii/ERROS.md', 'hii/test']
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', *paths]).returncode:
        raise ValueError('histórico ou testes da origem possuem alterações locais')
    historico = (origem / 'hii/ERROS.md').read_text(encoding='utf-8')
    ids = [int(m.group(1)) for m in CABECALHO.finditer(historico)]
    if len(set(ids)) != len(ids):
        raise ValueError('identificador repetido no histórico')
    arquivos = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/test'], text=True).split('\0')
    origem_casos, local_casos = defaultdict(list), defaultdict(list)
    digest = hashlib.sha256()
    for nome in sorted(n for n in arquivos if n.endswith('.mjs')):
        for n, linha in titulos_de_casos((origem / nome).read_text(encoding='utf-8')):
            origem_casos[n].append((nome, linha))
    for arq in sorted((ROOT / 'test').glob('*.test.mjs')):
        conteudo = arq.read_bytes()
        digest.update(arq.name.encode() + b'\0' + hashlib.sha256(conteudo).digest())
        for n, linha in titulos_de_casos(conteudo.decode('utf-8')):
            local_casos[n].append((arq.name, linha))
    URL = f'https://github.com/rafaelvpolan/hii-claude/blob/{PIN}/'
    linhas = ['# Casos de teste históricos por título literal', '',
              f'Origem: `{PIN}`. Impressão dos testes locais: `{digest.hexdigest()}`. Gerado por `python3 tools/auditar-casos-historicos.py --origem <checkout> --saida docs/casos-historicos.md`.', '',
              'Compara apenas IDs E-n em títulos literais de `test(...)` ou `it(...)` no início da linha; ignora nomes dinâmicos, chamadas em outras posições e métodos como `test.skip`. É uma busca textual que pode reconhecer exemplos em comentários de bloco; não inspeciona o corpo nem detecta opções de skip, cobertura, execução ou equivalência. IDs ausentes no título não provam falta de teste. Consulte os arquivos e a matriz funcional antes de qualquer conclusão.', '',
              '| ID | Casos literais na origem | Casos literais locais | Classificação da evidência |', '| --- | --- | --- | --- |']
    contagem = Counter()
    for n in sorted(ids):
        orig, dest = origem_casos[n], local_casos[n]
        cat = ('Casos com ID nos dois lados' if orig and dest else 'Só caso local com ID' if dest else 'Só caso de origem com ID' if orig else 'Sem caso com ID literal')
        contagem[cat] += 1
        a = ', '.join(f'[{Path(p).name}:{l}]({URL}{p}#L{l})' for p, l in orig) or '—'
        b = ', '.join(f'[{p}:{l}](../test/{p}#L{l})' for p, l in dest) or '—'
        linhas.append(f'| E-{n} | {a} | {b} | {cat} |')
    linhas.extend(['', f'Total: {len(ids)} entradas. ' + '; '.join(f'{k}: {v}' for k, v in sorted(contagem.items())) + '.', ''])
    return '\n'.join(linhas)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origem', required=True, type=Path)
    parser.add_argument('--saida', required=True, type=Path)
    args = parser.parse_args()
    texto = gerar(args.origem)
    args.saida.write_text(texto, encoding='utf-8')
    print(texto.splitlines()[-1])

if __name__ == '__main__':
    main()
