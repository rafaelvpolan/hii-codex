import importlib.util
import subprocess
import tempfile
import unittest
from pathlib import Path

CAMINHO = Path(__file__).resolve().parent.parent / 'tools' / 'verificar-auditorias.py'
espec = importlib.util.spec_from_file_location('verificar_auditorias', CAMINHO)
mod = importlib.util.module_from_spec(espec)
espec.loader.exec_module(mod)


class InventarioTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='hii-inventario-teste-')
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        def git(*args):
            return subprocess.check_output(['git', '-C', str(self.repo), *args], stderr=subprocess.DEVNULL).decode().strip()
        self.git = git
        git('init', '-q')
        (self.repo / 'a.txt').write_text('origem', encoding='utf8')
        (self.repo / 'b.txt').write_text('origem', encoding='utf8')
        git('add', 'a.txt', 'b.txt')
        git('-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'base')
        self.pin = git('rev-parse', 'HEAD')
        self.a = '| `a.txt` | destino | classificação | ação |\n'
        self.b = '| `b.txt` | — | pendente | ação |\n'

    def verificar(self, matriz):
        return mod.verificar_inventario(self.repo, matriz, self.pin)

    def test_inventario_e_origem_fixados(self):
        self.assertEqual(self.verificar(self.a + self.b), 2)
        (self.repo / 'a.txt').write_text('alterado', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'alterações'):
            self.verificar(self.a + self.b)
        self.git('checkout', '--', 'a.txt')
        with self.assertRaisesRegex(ValueError, 'commit fixado'):
            mod.verificar_inventario(self.repo, self.a + self.b, '0' * 40)

    def test_ausencia_extra_duplicacao_e_linha_malformada(self):
        for matriz in (self.a, self.a + self.b + self.a,
                       self.a + self.b + '| `c.txt` | — | parcial | ação |\n',
                       self.a + '| `b.txt` | — |  | ação |\n'):
            with self.subTest(matriz=matriz), self.assertRaises(ValueError):
                self.verificar(matriz)


class HistoricoTest(unittest.TestCase):
    def test_referencias_exigem_id_exato_e_arquivos_existentes(self):
        with tempfile.TemporaryDirectory() as tmp:
            origem, destino = Path(tmp) / 'origem', Path(tmp) / 'destino'
            origem.mkdir()
            destino.mkdir()
            fonte, alvo = origem / 'fonte.test.mjs', destino / 'alvo.test.mjs'
            fonte.write_text("// E-008 e E-80\nimport '../lib/modulo.mjs'", encoding='utf8')
            alvo.write_text("import '../motor-core/lib/modulo.mjs'", encoding='utf8')
            linha = '| E-8 | `fonte.test.mjs` | `alvo.test.mjs` | parcial |\n'
            (origem / 'nao-versionado.test.mjs').write_text('// E-008', encoding='utf8')
            self.assertEqual(mod.verificar_referencias_melhorias(destino, linha, [fonte]), 1)
            alvo.write_text("import '../motor-core/lib/outro.mjs'", encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'sem import comum'):
                mod.verificar_referencias_melhorias(destino, linha, [fonte])
            self.assertEqual(mod.verificar_referencias_melhorias(destino, linha.replace('`alvo.test.mjs`', '`alvo.test.mjs` (manual)'), [fonte]), 1)
            alvo.write_text("import '../motor-core/lib/modulo.mjs'", encoding='utf8')
            fonte.write_text('// E-80', encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'origem divergentes'):
                mod.verificar_referencias_melhorias(destino, linha, [fonte])
            fonte.write_text("// E-008\nimport '../lib/modulo.mjs'", encoding='utf8')
            alvo.unlink()
            with self.assertRaisesRegex(ValueError, 'destino ausente'):
                mod.verificar_referencias_melhorias(destino, linha, [fonte])

    def test_todas_as_melhorias_precisam_de_classificacao(self):
        historico = '### E-001 · primeiro\n### E-3 · terceiro\n'
        a = '| E-1 | origem | destino | parcial |\n'
        b = '| E-3 | — | — | pendente |\n'
        self.assertEqual(mod.verificar_melhorias(historico, a + b), 2)
        for evidencias in (a, a + b + a, a + b + '| E-2 | — | — | pendente |\n',
                           a + '| E-3 | — | — |  |\n'):
            with self.subTest(evidencias=evidencias), self.assertRaises(ValueError):
                mod.verificar_melhorias(historico, evidencias)
        with self.assertRaisesRegex(ValueError, 'duplicada'):
            mod.verificar_melhorias(historico + '### E-1 · duplicado\n', a + b)


if __name__ == '__main__':
    unittest.main()
