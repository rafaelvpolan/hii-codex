#!/usr/bin/env python3
"""Compara imports nomeados da origem com exports declarados no núcleo público."""
import argparse
import re
import subprocess
from collections import Counter
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
IMPORT = re.compile(r'''\bimport\s*\{([^}]*)\}\s*from\s*["']\./([A-Za-z0-9_-]+\.mjs)["']''', re.S)
EXPORT_DECL = re.compile(r'\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)')
EXPORT_LIST = re.compile(r'\bexport\s*\{([^}]*)\}')


def exportados(texto: str) -> set[str]:
    nomes = set(EXPORT_DECL.findall(texto))
    for bloco in EXPORT_LIST.findall(texto):
        for item in bloco.split(','):
            partes = item.strip().split()
            if partes:
                nomes.add(partes[-1])
    return nomes


def gerar(origem: Path) -> str:
    origem = origem.resolve()
    sha = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if sha != PIN:
        raise ValueError(f'origem não corresponde ao commit fixado: {sha}')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/lib']).returncode:
        raise ValueError('módulos da origem possuem alterações locais')
    arquivos = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/lib'], text=True).split('\0')
    destinos = ROOT / 'motor-core' / 'lib'
    linhas = ['# Interfaces importadas pela origem', '',
        f'Origem: `{PIN}`. Gerado por `python3 tools/auditar-interfaces.py --origem <checkout> --saida docs/interfaces-origem.md`.', '',
        'Análise textual de imports nomeados literais `./*.mjs` na origem e declarações de export no núcleo público. Ela não cobre imports dinâmicos, reexports por `*`, semântica, assinaturas, comportamento ou compatibilidade indireta. Um símbolo presente pode ter contrato diferente. A coluna indica ausência observada, não prova que o fluxo possa ser integrado.', '',
        '| Módulo de origem | Módulos importados ausentes | Símbolos importados não encontrados |',
        '| --- | --- | --- |']
    resumo = Counter()
    for nome in sorted(n for n in arquivos if n.endswith('.mjs')):
        texto = (origem / nome).read_text(encoding='utf-8')
        ausentes, simbolos = set(), set()
        for bloco, modulo in IMPORT.findall(texto):
            destino = destinos / modulo
            if not destino.is_file():
                ausentes.add(modulo)
                continue
            publicados = exportados(destino.read_text(encoding='utf-8'))
            for item in bloco.split(','):
                partes = item.strip().split()
                if partes and partes[0] not in publicados:
                    simbolos.add(f'{modulo}: {partes[0]}')
        if ausentes: resumo['módulos com imports ausentes'] += 1
        if simbolos: resumo['módulos com símbolos não encontrados'] += 1
        fmt = lambda itens: ', '.join(f'`{x}`' for x in sorted(itens)) or '—'
        linhas.append(f'| `{Path(nome).name}` | {fmt(ausentes)} | {fmt(simbolos)} |')
    linhas.extend(['', f'Total: {sum(bool(n.endswith(".mjs")) for n in arquivos)} módulos; ' + '; '.join(f'{k}: {v}' for k,v in sorted(resumo.items())) + '.', '',
        '## Interpretação das principais lacunas', '',
        '- A análise aponta módulos de comando e de laço que dependem de arquivos ainda ausentes: isso impede testar esses fluxos no núcleo público sem adaptação.',
        '- Os símbolos antigos de medição apontados no harness e no aval pertencem à interface da origem. O harness público foi reescrito para Codex, e o aval antigo não deve ser copiado como solução para Codex; não se deve restaurar essas funções apenas para satisfazer imports.',
        '- O módulo de medição total ainda depende de funções não disponíveis e precisa ser adaptado ao formato de sessão Codex, mantendo cobrança desconhecida quando não houver prova.', ''])
    return '\n'.join(linhas)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', required=True, type=Path)
    p.add_argument('--saida', required=True, type=Path)
    args = p.parse_args()
    relatorio = gerar(args.origem)
    args.saida.write_text(relatorio, encoding='utf-8')
    print(next(linha for linha in relatorio.splitlines() if linha.startswith('Total:'))) 


if __name__ == '__main__':
    main()
