#!/usr/bin/env python3
"""Inventaria testes/fixtures da origem sem executar testes nem publicar seu conteúdo."""
import argparse
import re
import subprocess
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
EXECUTADOS = {
    'fatia04-e265.test.mjs', 'fatia05-e266.test.mjs', 'fatia05-e267.test.mjs',
    'fatia06-e268.test.mjs', 'fatia06-e269.test.mjs', 'fatia09-e275.test.mjs',
    'base-empilhada.test.mjs', 'revisao-humana.test.mjs',
}
IMPORT = re.compile(r'''["'](?:\.\./)+lib/([A-Za-z0-9_-]+\.mjs)["']''')
TESTE = re.compile(r'^\s*(?:test|it)\s*\(', re.M)


def gerar(origem: Path) -> str:
    origem = origem.resolve()
    sha = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if sha != PIN:
        raise ValueError('origem não corresponde ao commit fixado')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/test']).returncode:
        raise ValueError('testes da origem possuem alterações locais')
    arquivos = subprocess.check_output(['git', '-C', str(origem), 'ls-files', '-z', '--', 'hii/test'], text=True).split('\0')
    arquivos = sorted(x for x in arquivos if x)
    linhas = ['# Auditoria dos arquivos de teste da origem', '',
      f'Origem: `{PIN}`. Geração: `python3 tools/auditar-testes.py --origem <checkout> --saida docs/auditoria-testes.md`.', '',
      'Inventário textual de arquivos versionados. A contagem de chamadas de teste é aproximada; imports dinâmicos, indiretos, padrões alternativos e dependências de skills podem não ser detectados. Menção a variáveis de mock antigas indica necessidade de revisão, não prova execução real. O [inventário por declaração](inventario-casos.md) identifica casos sintáticos sem afirmar execução. Somente o subconjunto explícito em `tools/testar-origem-selecionada.py` foi executado contra o núcleo público; nenhuma outra linha significa teste aprovado.', '',
      '| Arquivo | Testes declarados (aprox.) | Imports locais ausentes | Indicadores | Situação |',
      '| --- | ---: | --- | --- | --- |']
    for nome in arquivos:
        p = origem / nome
        rel = p.relative_to(origem / 'hii' / 'test').as_posix()
        if not nome.endswith('.mjs'):
            linhas.append(f'| `{rel}` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |')
            continue
        conteudo = p.read_text(encoding='utf-8')
        faltam = sorted(m for m in set(IMPORT.findall(conteudo)) if not (ROOT / 'motor-core' / 'lib' / m).is_file())
        marcadores = []
        if 'MOTOR_CLAUDE_BIN' in conteudo: marcadores.append('mock do provedor anterior')
        if re.search(r'\b(?:semSkills|SKILLS|DIR_DA_SKILL|skills)\b', conteudo, re.I): marcadores.append('referência a skills')
        if 'fixtures' in conteudo: marcadores.append('referência a fixtures')
        if p.name == 'review-pr-rodada.test.mjs':
            estado = '6 casos E-220 e 2 casos E-218 executados por extração literal controlada contra a triagem Codex; rodada e demais casos pendentes'
        elif p.name == 'review-pr-apoio.test.mjs':
            estado = '1 caso de argumentos e válvulas executado por extração literal; fixture E-198 confrontada em teste adaptado; CLI integrada e demais casos pendentes'
        elif p.name == 'correcao-20261102-g1.test.mjs':
            estado = '7 casos executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'lab-2010.test.mjs':
            estado = '6 casos executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'correcao-20261102-g2.test.mjs':
            estado = '10 casos executados; 1 diverge deliberadamente por recusar describe e testes ignorados; demais pendentes'
        elif p.name in ('correcao3.test.mjs', 'correcao4.test.mjs', 'rechecagem-lote3.test.mjs', 'pacote-qi-revisao.test.mjs', 'convergencia-f4.test.mjs'):
            estado = '1 caso executado por extração literal controlada; demais casos pendentes'
        elif p.name == 'fatia02-e255-e260.test.mjs':
            estado = '2 casos E-255 e E-257 executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'a10-fatiaC.test.mjs':
            estado = '8 casos E-288 executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'a10-fatiaB.test.mjs':
            estado = '6 casos E-274, E-281, E-282 e E-283 executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'causas-e216.test.mjs':
            estado = '4 casos isolados E-216 e E-239 executados por extração literal; teste de título diverge por HC-107; demais pendentes'
        elif p.name == 'lote6.test.mjs':
            estado = '1 caso E-143 executado por extração literal controlada; teste de CLI e demais casos pendentes'
        elif p.name == 'motor.test.mjs':
            estado = '19 casos de independência, base, lentes e seleção de fases executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'pacote-qi.test.mjs':
            estado = '2 casos E-100 executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'correcao2-fluxo.test.mjs':
            estado = '1 caso executado por extração literal controlada; demais casos pendentes'
        elif p.name == 'arena-correcao1.test.mjs':
            estado = '2 casos executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'arena-sem-commit.test.mjs':
            estado = '6 casos executados por extração literal controlada; demais casos pendentes'
        elif p.name == 'erros-pendentes.test.mjs':
            estado = '13 casos executados por extração literal controlada; demais casos pendentes'
        elif p.name in EXECUTADOS:
            estado = 'Executado no subconjunto controlado; rever integração'
        elif p.name == '_skill.mjs':
            estado = 'Auxiliar; adaptar consumidores'
        else:
            estado = 'Não executado neste levantamento'
        fmt = lambda xs: ', '.join(f'`{x}`' for x in xs) if xs else '—'
        linhas.append(f'| `{rel}` | {len(TESTE.findall(conteudo))} | {fmt(faltam)} | {", ".join(marcadores) or "—"} | {estado} |')
    linhas.extend(['', f'Total de arquivos versionados: {len(arquivos)}. Reproduza os testes selecionados com `python3 tools/testar-origem-selecionada.py --origem <checkout>`.', ''])
    return '\n'.join(linhas)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', type=Path, required=True)
    p.add_argument('--saida', type=Path, required=True)
    args = p.parse_args()
    saida = gerar(args.origem)
    args.saida.write_text(saida, encoding='utf-8')
    print(next(l for l in saida.splitlines() if l.startswith('Total de arquivos')))


if __name__ == '__main__':
    main()
