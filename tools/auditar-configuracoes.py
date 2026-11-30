#!/usr/bin/env python3
"""Compara campos JSON públicos sem publicar valores das configurações."""
import argparse
import json
import subprocess
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
ARQUIVOS = ('cadeia.json', 'especialistas.json', 'perfis.json', 'review-criteria.json')


def diferencas(a, b, caminho='$'):
    if type(a) is not type(b):
        return [caminho + ' (tipo)']
    if isinstance(a, dict):
        saida = []
        for chave in sorted(a.keys() | b.keys()):
            nome = caminho + '[' + json.dumps(chave, ensure_ascii=True) + ']'
            if chave not in a:
                saida.append(nome + ' (adicionado)')
            elif chave not in b:
                saida.append(nome + ' (removido)')
            else:
                saida.extend(diferencas(a[chave], b[chave], nome))
        return saida
    if isinstance(a, list):
        saida = []
        for i, (x, y) in enumerate(zip(a, b)):
            saida.extend(diferencas(x, y, f'{caminho}[{i}]'))
        if len(a) != len(b):
            saida.append(caminho + ' (quantidade)')
        return saida
    return [] if a == b else [caminho + ' (valor)']


def gerar(origem):
    origem = origem.resolve()
    git = lambda *args: subprocess.check_output(['git', '-C', str(origem), *args])
    if git('rev-parse', 'HEAD').decode().strip() != PIN:
        raise ValueError('origem fora do commit fixado')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/config']).returncode:
        raise ValueError('configuração versionada da origem foi alterada')
    linhas = ['# Diferenças estruturais das configurações', '',
              f'Origem: `{PIN}`. Gerado por `python3 tools/auditar-configuracoes.py --origem <checkout> --saida docs/configuracoes-diff.md`.', '',
              'Os caminhos apontam campos alterados sem copiar valores. Índices de listas são posicionais; igualdade de JSON não prova uso no ciclo. A interpretação e os demais arquivos estão em [auditoria das configurações](auditoria-configuracoes.md).', '',
              '| Arquivo | Campos diferentes |', '| --- | --- |']
    for nome in ARQUIVOS:
        a = json.loads((origem / 'hii/config' / nome).read_text(encoding='utf8'))
        b = json.loads((ROOT / 'motor-core/config' / nome).read_text(encoding='utf8'))
        campos = diferencas(a, b)
        fmt = ', '.join('`' + campo + '`' for campo in campos) if campos else 'Nenhum'
        linhas.append(f'| `{nome}` | {fmt} |')
    return '\n'.join(linhas) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origem', required=True, type=Path)
    parser.add_argument('--saida', required=True, type=Path)
    args = parser.parse_args()
    args.saida.write_text(gerar(args.origem), encoding='utf8')


if __name__ == '__main__':
    main()
