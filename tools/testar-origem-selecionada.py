#!/usr/bin/env python3
"""Executa subconjunto explícito de testes da origem contra o núcleo publicado."""
import argparse
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

PIN = '672ac32d95e80ba474f52c12bad2ac536bf07c02'
ROOT = Path(__file__).resolve().parent.parent
TESTES = {
    'review-pr-argv-selecionado.test.mjs': 1, 'review-pr-risco-selecionado.test.mjs': 6, 'review-pr-faixa-selecionado.test.mjs': 2, 'review-pr-ancora-divergencia.test.mjs': 1,
    'fatia04-e265.test.mjs': 5, 'fatia05-e266.test.mjs': 2, 'fatia05-e267.test.mjs': 3,
    'fatia06-e268.test.mjs': 2, 'fatia06-e269.test.mjs': 4, 'fatia09-e275.test.mjs': 2,
    'base-empilhada.test.mjs': 4, 'revisao-humana.test.mjs': 5,
    'erros-selecionados.test.mjs': 13, 'arena-selecionada.test.mjs': 30, 'contratos-selecionados.test.mjs': 7,
    'qi-selecionados.test.mjs': 2, 'independencia-selecionada.test.mjs': 8, 'saida-selecionada.test.mjs': 1, 'laco-selecionado.test.mjs': 4, 'plano-selecionado.test.mjs': 6, 'contrato-risco-selecionado.test.mjs': 2, 'base-selecionada.test.mjs': 7, 'requisitos-selecionados.test.mjs': 8, 'lentes-selecionadas.test.mjs': 2, 'cadeia-selecionada.test.mjs': 2,
}
FIXTURES = (
    'e265-desenhar-passada3.md', 'e265-desenhar-passada4.md',
    'e262-desenhar-passada3.md', 'e267-desenhar-passada4.md',
)


def resultado_completo(texto: str, esperados: int) -> bool:
    """Exige todos os contadores e rejeita contadores duplicados, pulos e testes ausentes."""
    resultados = re.findall(r'^ℹ (tests|pass|fail|cancelled|skipped|todo) (\d+)$', texto, re.M)
    valores = {}
    for nome, valor in resultados:
        if nome in valores:
            return False
        valores[nome] = int(valor)
    return valores == {'tests': esperados, 'pass': esperados, 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}


def ambiente_controlado(origem: dict, tmp: Path) -> dict:
    """Não é sandbox: restringe a herança e usa homes temporários para os testes."""
    permitidas = {'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'SYSTEMDRIVE', 'COMSPEC', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ', 'TERM'}
    env = {k: v for k, v in origem.items() if k.upper() in permitidas}
    home = tmp / 'home'
    env.update(HOME=str(home), USERPROFILE=str(home), CODEX_HOME=str(tmp / 'codex'), MOTOR_HOME=str(tmp / 'motor'),
        XDG_CONFIG_HOME=str(home / '.config'), XDG_CACHE_HOME=str(home / '.cache'), XDG_STATE_HOME=str(home / '.local/state'),
        TMPDIR=str(tmp / 'tmp'), TMP=str(tmp / 'tmp'), TEMP=str(tmp / 'tmp'), HII_CODEX_BIN='/usr/bin/false',
        GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull)
    return env


def executar(origem: Path) -> bool:
    origem = origem.resolve()
    commit = subprocess.check_output(['git', '-C', str(origem), 'rev-parse', 'HEAD'], text=True).strip()
    if commit != PIN:
        raise ValueError(f'origem não corresponde ao commit fixado: {commit}')
    if subprocess.run(['git', '-C', str(origem), 'diff', '--quiet', 'HEAD', '--', 'hii/test']).returncode:
        raise ValueError('testes da origem possuem alterações locais')
    src = origem / 'hii' / 'test'
    sucesso = True
    with tempfile.TemporaryDirectory(prefix='hii-testes-origem-') as temporario:
        tmp = Path(temporario)
        (tmp / 'test' / 'fixtures').mkdir(parents=True)
        for nome in ('tmp', 'home', 'motor', 'codex'):
            (tmp / nome).mkdir()
        env = ambiente_controlado(dict(os.environ), tmp)
        (tmp / 'lib').symlink_to(ROOT / 'motor-core' / 'lib', target_is_directory=True)
        (tmp / 'skills').symlink_to(ROOT / 'skills', target_is_directory=True)
        for nome in TESTES:
            if nome not in ('review-pr-faixa-selecionado.test.mjs', 'review-pr-ancora-divergencia.test.mjs', 'review-pr-risco-selecionado.test.mjs', 'review-pr-argv-selecionado.test.mjs', 'erros-selecionados.test.mjs', 'arena-selecionada.test.mjs', 'contratos-selecionados.test.mjs', 'qi-selecionados.test.mjs', 'independencia-selecionada.test.mjs', 'saida-selecionada.test.mjs', 'laco-selecionado.test.mjs', 'plano-selecionado.test.mjs', 'contrato-risco-selecionado.test.mjs', 'base-selecionada.test.mjs', 'requisitos-selecionados.test.mjs', 'lentes-selecionadas.test.mjs', 'cadeia-selecionada.test.mjs'):
                shutil.copyfile(src / nome, tmp / 'test' / nome)
        apoio = (src / 'review-pr-apoio.test.mjs').read_text(encoding='utf8')
        inicio_argv = "test('portao: --min-aprovacoes e MOTOR_MIN_APROVACOES sairam do motor'"
        fim_argv = '// E-193 e E-194'
        if apoio.count(inicio_argv) != 1 or apoio.count(fim_argv) != 1 or apoio.index(inicio_argv) >= apoio.index(fim_argv):
            raise ValueError('marcadores do teste de argv da origem mudaram')
        imports_argv = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FLAGS_COM_VALOR, validarArgumentos } from '../lib/argv.mjs'
import { VALVULAS } from '../lib/valvulas.mjs'
"""
        (tmp / 'test' / 'review-pr-argv-selecionado.test.mjs').write_text(imports_argv + apoio[apoio.index(inicio_argv):apoio.index(fim_argv)], encoding='utf8')
        fixture_patch = re.findall(r'^const PATCH = .+$', apoio, re.M)
        if len(fixture_patch) != 1:
            raise ValueError('fixture de patch da origem não identificada unicamente')
        teste_ancora = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { linhasDoDiff } from '../skills/hii-review-pr/ancoras.mjs'
""" + fixture_patch[0] + """
test('E-198: trecho histórico incompleto não é prova de âncora', () => {
  const patch = 'diff --git a/src/x.ts b/src/x.ts\\n--- a/src/x.ts\\n+++ b/src/x.ts\\n' + PATCH + '\\n'
  const resultado = linhasDoDiff(patch)
  assert.equal(resultado.completo, false)
  assert.match(resultado.erros.join(' '), /linha inválida dentro do hunk/)
  const corrigido = patch.replace('@@ -10,4 +10,6 @@', '@@ -10,3 +10,5 @@')
  assert.equal(linhasDoDiff(corrigido).completo, true)
})
"""
        (tmp / 'test' / 'review-pr-ancora-divergencia.test.mjs').write_text(teste_ancora, encoding='utf8')
        rodada = (src / 'review-pr-rodada.test.mjs').read_text(encoding='utf8')
        ini_aux, fim_aux = '/** O gatilho de risco isolado:', "test('E-220 a: negador na mesma"
        ini_risco, fim_risco = fim_aux, '// --- E-222: o diff'
        for marcador in (ini_aux, fim_aux, ini_risco, fim_risco):
            if rodada.count(marcador) != 1:
                raise ValueError('marcadores dos testes de triagem da origem mudaram')
        if not rodada.index(ini_aux) < rodada.index(fim_aux) == rodada.index(ini_risco) < rodada.index(fim_risco):
            raise ValueError('ordem dos testes de triagem da origem mudou')
        imports_risco = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as triagem from '../skills/hii-review-pr/triagem.mjs'
const semSkills = false
"""
        auxiliares = []
        for nome in ('diffDe', 'enche', 'ARQUIVO', 'classifica', 'CORPO_2166'):
            achados = re.findall(r'^const ' + nome + r' = .+$', rodada, re.M)
            if len(achados) != 1:
                raise ValueError(f'auxiliar de triagem {nome} não identificado unicamente')
            auxiliares.append(achados[0])
        (tmp / 'test' / 'review-pr-risco-selecionado.test.mjs').write_text(imports_risco + '\n'.join(auxiliares) + '\n' + rodada[rodada.index(ini_aux):rodada.index(fim_aux)] + rodada[rodada.index(ini_risco):rodada.index(fim_risco)], encoding='utf8')
        ini_faixa = "test('E-218 A: fail-closed"
        fim_faixa = "test('E-218 A: `triagem <n>`"
        ids_faixa = re.findall(r'^const ids = .+$', rodada, re.M)
        if rodada.count(ini_faixa) != 1 or rodada.count(fim_faixa) != 1 or rodada.index(ini_faixa) >= rodada.index(fim_faixa) or len(ids_faixa) != 1:
            raise ValueError('marcadores dos testes de faixa da origem mudaram')
        (tmp / 'test' / 'review-pr-faixa-selecionado.test.mjs').write_text(imports_risco + '\n'.join(auxiliares) + '\n' + ids_faixa[0] + '\n' + rodada[rodada.index(ini_faixa):rodada.index(fim_faixa)], encoding='utf8')
        original = (src / 'erros-pendentes.test.mjs').read_text(encoding='utf8')
        def trecho(inicio, fim):
            if original.count(inicio) != 1 or original.count(fim) != 1:
                raise ValueError('marcadores dos testes de origem mudaram')
            return original[original.index(inicio):original.index(fim)]
        imports = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decidirEspecs, lerElenco } from '../lib/despacho.mjs'
import { motivoSemVeredito } from '../lib/veredito.mjs'
import { escopoDaEntrega, fingerprintDoTrabalho } from '../lib/evidencias.mjs'
import { comandoEscopado } from '../lib/pre-checagem.mjs'
import { validarPlano } from '../lib/contrato.mjs'
import { run } from '../lib/git.mjs'
"""
        secoes = [
            trecho('async function repo() {', '// --- E-008 ---'),
            trecho('// --- E-008 ---', "test('E-010: risco high"),
            trecho('// --- E-009 ---', '// --- E-013 ---'),
            trecho('// --- E-014 ---', "test('E-014: write set vermelho"),
        ]
        (tmp / 'test' / 'erros-selecionados.test.mjs').write_text(imports + '\n'.join(secoes), encoding='utf8')
        arena = (src / 'arena-sem-commit.test.mjs').read_text(encoding='utf8')
        def trecho_arena(inicio, fim):
            if arena.count(inicio) != 1 or arena.count(fim) != 1:
                raise ValueError('marcadores da arena de origem mudaram')
            return arena[arena.index(inicio):arena.index(fim)]
        imports_arena = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as ev from '../lib/evidencias.mjs'
import * as cadeia from '../lib/cadeia.mjs'
import * as esqueleto from '../lib/esqueleto.mjs'
import * as vermelho from '../lib/vermelho.mjs'
import * as zambot from '../lib/zambot.mjs'
import * as harness from '../lib/harness.mjs'
import * as despacho from '../lib/despacho.mjs'
import * as risco from '../lib/risco.mjs'
import * as contratos from '../lib/contratos.mjs'
import * as desenhar from '../lib/desenhar.mjs'
import * as lotes from '../lib/lotes.mjs'
import * as escopo from '../lib/escopo-da-entrega.mjs'
import { execFileSync } from 'node:child_process'
import { run } from '../lib/git.mjs'
import { conferirSabotagem } from '../lib/sabotagem.mjs'
import * as sabotagem from '../lib/sabotagem.mjs'
import { lerElenco } from '../lib/despacho.mjs'
"""
        secoes_arena = [
            trecho_arena('async function git(dir, ...args) {', 'const commits = async dir'),
            "const head = dir => git(dir, 'rev-parse', 'HEAD')\n",
            trecho_arena("test('E-018: a arvore do indice", "test('E-018: abrir --sobre"),
            trecho_arena("test('E-019: a cadeia", "test('E-019: diffDaEntrega"),
            trecho_arena('const elenco = lerElenco()', "test('E-022: plano do modo cadeia"),
            trecho_arena("test('E-026: a arvore do trabalho", '// --- E-025'),
        ]
        correcao = (src / 'arena-correcao1.test.mjs').read_text(encoding='utf8')
        inicio, fim = "test('E-047: .git/info/attributes", '// --- E-049'
        if correcao.count(inicio) != 1 or correcao.count(fim) != 1:
            raise ValueError('marcadores da correção de origem mudaram')
        secoes_arena.append(correcao[correcao.index(inicio):correcao.index(fim)])
        fluxo = (src / 'correcao2-fluxo.test.mjs').read_text(encoding='utf8')
        inicio_m4, fim_m4 = "test('M4: runner ./node_modules/.bin ausente", '// --- M6'
        if fluxo.count(inicio_m4) != 1 or fluxo.count(fim_m4) != 1:
            raise ValueError('marcadores do runner de origem mudaram')
        secoes_arena.append("const tmp = prefixo => mkdtempSync(join(tmpdir(), `motor-${prefixo}-`))\n")
        secoes_arena.append("const mt = (id, agente, arquivos, criterios = ['teste'], dependeDe = []) => ({ id, titulo: id, instrucao: 'i', agente, dependeDe, arquivos, criterios })\n")
        secoes_arena.append(fluxo[fluxo.index(inicio_m4):fluxo.index(fim_m4)])
        correcao3 = (src / 'correcao3.test.mjs').read_text(encoding='utf8')
        inicio_r2, fim_r2 = "test('R2-1: falha de assercao", "test('R2-1: o vermelho so de import"
        soma = re.findall(r'^const TESTE_DA_SOMA = .+$', correcao3, re.M)
        if correcao3.count(inicio_r2) != 1 or correcao3.count(fim_r2) != 1 or len(soma) != 1:
            raise ValueError('marcadores da prova vermelha de origem mudaram')
        secoes_arena.append(soma[0] + '\n' + correcao3[correcao3.index(inicio_r2):correcao3.index(fim_r2)])
        correcao4 = (src / 'correcao4.test.mjs').read_text(encoding='utf8')
        inicio_1a, fim_1a = "test('1a: espaco e quebra de linha", "test('1a: o Dumont reformata"
        if correcao4.count(inicio_1a) != 1 or correcao4.count(fim_1a) != 1:
            raise ValueError('marcadores da formatação de origem mudaram')
        secoes_arena.append(correcao4[correcao4.index(inicio_1a):correcao4.index(fim_1a)])
        for nome, inicio_teste, fim_teste in [
            ('rechecagem-lote3.test.mjs', "test('(b)/E-127: colchete em APPROVED", "test('(b)/E-127: APPROVED que lista"),
            ('pacote-qi-revisao.test.mjs', "test('M3/E-112:", '// ============================================================================\n// M4 · E-113'),
        ]:
            fonte = (src / nome).read_text(encoding='utf8')
            if fonte.count(inicio_teste) != 1 or fonte.count(fim_teste) != 1:
                raise ValueError(f'marcadores de {nome} mudaram')
            secoes_arena.append(fonte[fonte.index(inicio_teste):fonte.index(fim_teste)])
        convergencia = (src / 'convergencia-f4.test.mjs').read_text(encoding='utf8')
        inicio_132, fim_132 = "test('E-132: o tempo limite padrao", '// claude falso que DORME'
        if convergencia.count(inicio_132) != 1 or convergencia.count(fim_132) != 1:
            raise ValueError('marcadores do timeout de origem mudaram')
        secoes_arena.append(convergencia[convergencia.index(inicio_132):convergencia.index(fim_132)])
        g2 = (src / 'correcao-20261102-g2.test.mjs').read_text(encoding='utf8')
        inicio_g2 = 'function elencoDoMotor() {'
        if g2.count(inicio_g2) != 1:
            raise ValueError('marcador do conjunto g2 mudou')
        teste_amplo = "test('E-119: o nome casa no titulo"
        teste_base = "test('E-119: a garantia que aponta teste da base"
        if g2.count(teste_amplo) != 1 or g2.count(teste_base) != 1:
            raise ValueError('marcadores do teste de títulos mudaram')
        # A origem aceita describe e testes ignorados como evidência; o port recusa.
        secoes_arena.append(g2[g2.index(inicio_g2):g2.index(teste_amplo)] + g2[g2.index(teste_base):])
        lab = (src / 'lab-2010.test.mjs').read_text(encoding='utf8')
        for inicio_lab, fim_lab in [("test('E-174: nome de API", "test('E-175 (parte 2):"), ("test('E-176: o pedido do Desenhar", '// A6 (20/10)')]:
            if lab.count(inicio_lab) != 1 or lab.count(fim_lab) != 1:
                raise ValueError('marcadores dos testes de contratos mudaram')
            secoes_arena.append(lab[lab.index(inicio_lab):lab.index(fim_lab)])
        inicio_177, fim_177 = "test('E-177: arquivo auxiliar", '// E-180 (20/10)'
        inicio_180 = "test('E-180: o texto do lote aprovado"
        if lab.count(inicio_177) != 1 or lab.count(fim_177) != 1 or lab.count(inicio_180) != 1:
            raise ValueError('marcadores de vermelho e lotes mudaram')
        secoes_arena.extend([lab[lab.index(inicio_177):lab.index(fim_177)], lab[lab.index(inicio_180):]])
        inicio_183, fim_183 = "test('E-183: arquivo da raiz previsto", "test('E-183: o fecho da microtask"
        if g2.count(inicio_183) != 1 or g2.count(fim_183) != 1:
            raise ValueError('marcadores de escopo da raiz mudaram')
        secoes_arena.append(g2[g2.index(inicio_183):g2.index(fim_183)])
        (tmp / 'test' / 'arena-selecionada.test.mjs').write_text(imports_arena + '\n'.join(secoes_arena), encoding='utf8')
        g1 = (src / 'correcao-20261102-g1.test.mjs').read_text(encoding='utf8')
        inicio_g1, fim_g1 = 'const tmp = p =>', '// E-168: identificador do framework'
        if g1.count(inicio_g1) != 1 or g1.count(fim_g1) != 1:
            raise ValueError('marcadores dos testes de contratos mudaram')
        imports_g1 = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as contratos from '../lib/contratos.mjs'
"""
        (tmp / 'test' / 'contratos-selecionados.test.mjs').write_text(imports_g1 + g1[g1.index(inicio_g1):g1.index(fim_g1)], encoding='utf8')
        qi = (src / 'pacote-qi.test.mjs').read_text(encoding='utf8')
        marcadores_qi = ('function escrever(dir, caminho, conteudo) {', 'async function repoBase(',
                         'const bloco = (caminho, n) =>', "test('Q2/E-100: com o diff em lotes")
        if any(qi.count(marcador) != 1 for marcador in marcadores_qi):
            raise ValueError('marcadores dos testes de grafo e lotes mudaram')
        imports_qi = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as grafo from '../lib/grafo-do-diff.mjs'
import * as lotes from '../lib/lotes.mjs'
"""
        auxiliares = qi[qi.index(marcadores_qi[0]):qi.index(marcadores_qi[1])]
        casos = qi[qi.index(marcadores_qi[2]):qi.index(marcadores_qi[3])]
        (tmp / 'test' / 'qi-selecionados.test.mjs').write_text(imports_qi + auxiliares + casos, encoding='utf8')
        motor = (src / 'motor.test.mjs').read_text(encoding='utf8')
        inicio_indep = "const { contextoDeIndependencia, independentes, legivel } = await import('../lib/independencia.mjs')"
        fim_indep = "import { porQueDaPosicao } from '../lib/cadeia.mjs'"
        if motor.count(inicio_indep) != 1 or motor.count(fim_indep) != 1:
            raise ValueError('marcadores da independência mudaram')
        imports_indep = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
"""
        (tmp / 'test' / 'independencia-selecionada.test.mjs').write_text(imports_indep + motor[motor.index(inicio_indep):motor.index(fim_indep)], encoding='utf8')
        lote6 = (src / 'lote6.test.mjs').read_text(encoding='utf8')
        inicio_saida = "test('E-143: o resumo guarda"
        fim_saida = "test('E-143: na CLI,"
        if lote6.count(inicio_saida) != 1 or lote6.count(fim_saida) != 1:
            raise ValueError('marcadores de saída curta mudaram')
        imports_saida = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as saidaCurta from '../lib/saida-curta.mjs'
"""
        (tmp / 'test' / 'saida-selecionada.test.mjs').write_text(imports_saida + lote6[lote6.index(inicio_saida):lote6.index(fim_saida)], encoding='utf8')
        causas = (src / 'causas-e216.test.mjs').read_text(encoding='utf8')
        inicio_laco = "test('E-216 item 5: freioDeVoltas"
        fim_laco = "test('E-216 item 5: o laco que anda"
        if causas.count(inicio_laco) != 1 or causas.count(fim_laco) != 1:
            raise ValueError('marcadores de políticas do laço mudaram')
        imports_laco = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as laco from '../lib/politica-laco.mjs'
import * as desenhar from '../lib/desenhar.mjs'
import * as preservacao from '../lib/preservacao.mjs'
"""
        inicio_desenho = "test('E-216 item 1: achado novo"
        fim_desenho = '// ============================================================================\n// Item 2'
        if causas.count(inicio_desenho) != 1 or causas.count(fim_desenho) != 1:
            raise ValueError('marcadores da política de desenho mudaram')
        pontos_preservacao = ("const OK =", "const estadoDe =", "test('E-239: mudar so o comando", '// ============================================================================\n// Item 3')
        if any(causas.count(ponto) != 1 for ponto in pontos_preservacao):
            raise ValueError('marcadores de preservação mudaram')
        dados_preservacao = causas[causas.index(pontos_preservacao[0]):causas.index(pontos_preservacao[1])]
        casos_preservacao = causas[causas.index(pontos_preservacao[2]):causas.index(pontos_preservacao[3])]
        (tmp / 'test' / 'laco-selecionado.test.mjs').write_text(imports_laco + dados_preservacao + causas[causas.index(inicio_laco):causas.index(fim_laco)] + causas[causas.index(inicio_desenho):causas.index(fim_desenho)] + casos_preservacao, encoding='utf8')
        fatia_b = (src / 'a10-fatiaB.test.mjs').read_text(encoding='utf8')
        pontos_b = ('const OKC =', "test('E-281: o plano valida", "test('E-281: a fase dispensada", 'const TEXTO_D =', "test('E-283: falasHumanasDoTranscript")
        if any(fatia_b.count(ponto) != 1 for ponto in pontos_b):
            raise ValueError('marcadores de plano e decisões mudaram')
        imports_b = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as contratoLib from '../lib/contrato.mjs'
import * as decisoesLib from '../lib/decisoes-do-dono.mjs'
import * as derivadosLib from '../lib/derivados.mjs'
import * as escopoLib from '../lib/escopo-da-entrega.mjs'
"""
        casos_b = fatia_b[fatia_b.index(pontos_b[0]):fatia_b.index(pontos_b[2])]
        casos_b += fatia_b[fatia_b.index(pontos_b[3]):fatia_b.index(pontos_b[4])]
        inicio_helper = 'function cmd(binario, argumentos,'
        fim_helper = "test('E-282: criterio escopado"
        inicio_282 = "test('E-282: escopo NAO e brecha"
        fim_282 = "const contratoLib = await import('../lib/contrato.mjs')"
        if any(fatia_b.count(ponto) != 1 for ponto in [inicio_helper, fim_helper, inicio_282, fim_282]):
            raise ValueError('marcadores de critérios derivados mudaram')
        casos_b += fatia_b[fatia_b.index(inicio_helper):fatia_b.index(fim_helper)]
        casos_b += fatia_b[fatia_b.index(inicio_282):fatia_b.index(fim_282)]
        inicio_274 = "test('E-274: a conferencia do teto"
        if fatia_b.count(inicio_274) != 1:
            raise ValueError('marcador de teto e corte mudou')
        casos_b += fatia_b[fatia_b.index(inicio_274):]
        (tmp / 'test' / 'plano-selecionado.test.mjs').write_text(imports_b + casos_b, encoding='utf8')
        fatia_02 = (src / 'fatia02-e255-e260.test.mjs').read_text(encoding='utf8')
        pontos_02 = ('const tmp = p =>', 'const estadoDe =', 'const OBJETIVO =', 'const MODULO =')
        if any(fatia_02.count(ponto) != 1 for ponto in pontos_02):
            raise ValueError('marcadores de contrato e risco mudaram')
        imports_02 = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as contratos from '../lib/contratos.mjs'
import * as risco from '../lib/risco.mjs'
"""
        casos_02 = fatia_02[fatia_02.index(pontos_02[0]):fatia_02.index(pontos_02[1])]
        casos_02 += fatia_02[fatia_02.index(pontos_02[2]):fatia_02.index(pontos_02[3])]
        (tmp / 'test' / 'contrato-risco-selecionado.test.mjs').write_text(imports_02 + casos_02, encoding='utf8')
        inicio_helpers_base, fim_helpers_base = 'function repoComFontes(arquivos) {', 'const VALIDADORES ='
        inicio_base, fim_base = 'const CONFIG_DE_REVIEW =', "import { pacoteDoArquivo } from '../lib/cadeia.mjs'"
        if any(motor.count(ponto) != 1 for ponto in [inicio_helpers_base, fim_helpers_base, inicio_base, fim_base]):
            raise ValueError('marcadores dos testes de base mudaram')
        imports_base = """import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { achadosRecorrentes, baseParaOPayload, casaCaminho, ingerirVeredito, lerBase, regrasDeclaradas, regrasParaOsArquivos } from '../lib/base.mjs'
"""
        casos_base = motor[motor.index(inicio_helpers_base):motor.index(fim_helpers_base)]
        casos_base += motor[motor.index(inicio_base):motor.index(fim_base)]
        (tmp / 'test' / 'base-selecionada.test.mjs').write_text(imports_base + casos_base, encoding='utf8')
        fatia_c = (src / 'a10-fatiaC.test.mjs').read_text(encoding='utf8')
        inicio_c, fim_c = "const requisitos = await import('../lib/requisitos.mjs')", "test('E-288: a evidencia que deixa requisito"
        if fatia_c.count(inicio_c) != 1 or fatia_c.count(fim_c) != 1:
            raise ValueError('marcadores dos requisitos de origem mudaram')
        imports_c = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\n"
        (tmp / 'test' / 'requisitos-selecionados.test.mjs').write_text(imports_c + fatia_c[fatia_c.index(inicio_c):fatia_c.index(fim_c)], encoding='utf8')
        inicio_lentes = "test('as lentes entram pelo stack do diff"
        fim_lentes = "test('a vizinhanca le o padrao real do disco"
        if motor.count(inicio_lentes) != 1 or motor.count(fim_lentes) != 1:
            raise ValueError('marcadores dos testes de lentes mudaram')
        imports_lentes = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { lentesPara, TODAS_AS_LENTES } from '../lib/revisao.mjs'\nimport { lerElenco } from '../lib/despacho.mjs'\n"
        (tmp / 'test' / 'lentes-selecionadas.test.mjs').write_text(imports_lentes + motor[motor.index(inicio_lentes):motor.index(fim_lentes)], encoding='utf8')
        inicio_cadeia = "test('condicao da fase e deterministica"
        proximo_cadeia = "test('a cadeia encolhe"
        if motor.count(inicio_cadeia) != 1 or motor.count(proximo_cadeia) != 1:
            raise ValueError('marcadores dos testes de cadeia mudaram')
        fim_cadeia = motor.find("test('", motor.index(proximo_cadeia) + len("test('"))
        if fim_cadeia < 0: raise ValueError('fim dos testes de cadeia não encontrado')
        imports_cadeia = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { avaliarQuando, fasesAplicaveis } from '../lib/cadeia.mjs'\nimport { lerElenco } from '../lib/despacho.mjs'\nconst elenco = lerElenco()\n"
        (tmp / 'test' / 'cadeia-selecionada.test.mjs').write_text(imports_cadeia + motor[motor.index(inicio_cadeia):fim_cadeia], encoding='utf8')
        for nome in FIXTURES:
            shutil.copyfile(src / 'fixtures' / nome, tmp / 'test' / 'fixtures' / nome)
        for nome in TESTES:
            try:
                r = subprocess.run(
                    ['node', '--test', '--test-reporter=spec', '--test-timeout=20000', str(tmp / 'test' / nome)],
                    env=env, capture_output=True, text=True, timeout=30,
                )
            except subprocess.TimeoutExpired:
                print(f'{nome}: tempo esgotado')
                sucesso = False
                continue
            resumo = [linha for linha in r.stdout.splitlines() if linha.startswith(('ℹ tests ', 'ℹ pass ', 'ℹ fail ', 'ℹ skipped '))]
            print(f"{nome}: status={r.returncode}; " + ('; '.join(resumo) or 'sem resumo'))
            if r.returncode != 0 or not resultado_completo(r.stdout, TESTES[nome]):
                print(f'{nome}: contagem incompleta, inesperada ou testes pulados')
                print(r.stdout[-4000:])
                print(r.stderr[-2000:])
                sucesso = False
    return sucesso


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--origem', required=True, type=Path)
    args = p.parse_args()
    if not executar(args.origem):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
