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


if __name__ == '__main__':
    unittest.main()
