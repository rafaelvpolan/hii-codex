import importlib.util
import unittest
from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'tools/auditar-casos-historicos.py'
spec = importlib.util.spec_from_file_location('auditar_casos', path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class CasosHistoricosTest(unittest.TestCase):
    def test_titulos_literais_com_ids_e_sem_comentarios_ou_skip(self):
        texto = "\n".join([
            "// test('E-1 ignorado', () => {})",
            "test.skip('E-2 ignorado', () => {})",
            "test('E-003 e E-4: descricao', () => {})",
            'it("E-5: caso", () => {})',
            "test(nomeDinamico, () => {})",
        ])
        self.assertEqual(list(mod.titulos_de_casos(texto)), [(3, 3), (4, 3), (5, 4)])

if __name__ == '__main__':
    unittest.main()
