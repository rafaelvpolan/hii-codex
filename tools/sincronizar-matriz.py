#!/usr/bin/env python3
"""Sincroniza referências da matriz com auditorias detalhadas, sem inferir equivalência."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINHA = re.compile(r'^\| `([^`]+)` \| (.*?) \| (.*?) \| (.*?) \|$')


def tabela(texto, tamanho):
    itens = {}
    for linha in texto.splitlines():
        if not linha.startswith('| `'):
            continue
        colunas = [x.strip() for x in linha.strip('|').split('|')]
        if len(colunas) != tamanho:
            continue
        nome = colunas[0].strip('`')
        if nome in itens:
            raise ValueError(f'linha duplicada: {nome}')
        itens[nome] = colunas[1:]
    return itens


def sincronizar(matriz, modulos, testes):
    modulos, testes = tabela(modulos, 3), tabela(testes, 5)
    vistos_modulos, vistos_testes = set(), set()
    saida = []
    for linha in matriz.splitlines():
        m = LINHA.match(linha)
        if not m:
            saida.append(linha)
            continue
        origem, destino, classe, acao = m.groups()
        if origem.startswith('hii/lib/'):
            nome = origem.removeprefix('hii/lib/')
            if nome not in modulos or nome in vistos_modulos:
                raise ValueError(f'módulo ausente ou duplicado: {nome}')
            vistos_modulos.add(nome)
            comparacao, referencias = modulos[nome]
            if classe in ('Extraído; equivalência pendente', 'Presente; integração pendente'):
                classe = 'Presente; integração pendente'
                acao = f'{comparacao}; referências textuais: {referencias}. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md).'
            elif classe == 'Não publicado' and comparacao != 'Ausente':
                raise ValueError(f'classificação desatualizada: {nome}')
        elif origem.startswith('hii/test/'):
            nome = origem.removeprefix('hii/test/')
            if nome not in testes or nome in vistos_testes:
                raise ValueError(f'teste ausente ou duplicado: {nome}')
            vistos_testes.add(nome)
            quantidade, ausentes, indicadores, estado = testes[nome]
            classe = 'Inventariado; cobertura pendente'
            acao = f'{estado}. Imports locais ausentes: {ausentes}; indicadores: {indicadores}. Ver [auditoria dos testes](auditoria-testes.md).'
        saida.append(f'| `{origem}` | {destino} | {classe} | {acao} |')
    if vistos_modulos != set(modulos) or vistos_testes != set(testes):
        raise ValueError(f'a matriz não cobre todas as entradas: módulos={sorted(set(modulos)-vistos_modulos)}, testes={sorted(set(testes)-vistos_testes)}')
    return '\n'.join(saida) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    caminho = ROOT / 'docs/auditoria-artefatos.md'
    antes = caminho.read_text(encoding='utf8')
    depois = sincronizar(antes, (ROOT / 'docs/auditoria-modulos.md').read_text(encoding='utf8'), (ROOT / 'docs/auditoria-testes.md').read_text(encoding='utf8'))
    if args.verificar:
        if antes != depois:
            raise SystemExit('matriz desatualizada; execute tools/sincronizar-matriz.py')
    else:
        caminho.write_text(depois, encoding='utf8')
    print('Matriz sincronizada com módulos e testes; equivalência funcional não presumida.')


if __name__ == '__main__':
    main()
