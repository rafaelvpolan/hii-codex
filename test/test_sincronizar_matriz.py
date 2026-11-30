import importlib.util
import unittest
from pathlib import Path

CAMINHO = Path(__file__).resolve().parent.parent / 'tools' / 'sincronizar-matriz.py'
espec = importlib.util.spec_from_file_location('sincronizar_matriz', CAMINHO)
mod = importlib.util.module_from_spec(espec)
espec.loader.exec_module(mod)


class MatrizTest(unittest.TestCase):
    def setUp(self):
        self.matriz = ('| `hii/lib/a.mjs` | `motor-core/lib/a.mjs` | Extraído; equivalência pendente | Ação |\n'
                       '| `hii/test/a.test.mjs` | — | Não portado | Ação |\n')
        self.modulos = '| `a.mjs` | Igual na sintaxe | `a.test.mjs` |\n'
        self.testes = '| `a.test.mjs` | 1 | — | — | Não executado neste levantamento |\n'

    def test_reproduz_e_atualiza_comparacao(self):
        saida = mod.sincronizar(self.matriz, self.modulos, self.testes)
        self.assertEqual(saida, mod.sincronizar(saida, self.modulos, self.testes))
        nova = mod.sincronizar(saida, self.modulos.replace('Igual na sintaxe', 'Diferente; analisar comportamento'), self.testes)
        self.assertIn('Diferente; analisar comportamento', nova)
        self.assertIn('Não executado neste levantamento', nova)

    def test_recusa_inventario_incompleto_ou_duplicado(self):
        with self.assertRaises(ValueError):
            mod.sincronizar(self.matriz, self.modulos + '| `b.mjs` | Ausente | — |\n', self.testes)
        with self.assertRaises(ValueError):
            mod.sincronizar(self.matriz, self.modulos + self.modulos, self.testes)


if __name__ == '__main__':
    unittest.main()
