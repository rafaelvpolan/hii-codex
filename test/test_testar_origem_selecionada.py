import importlib.util
import unittest
from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'tools/testar-origem-selecionada.py'
spec = importlib.util.spec_from_file_location('origem_selecionada', path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class ResultadoTest(unittest.TestCase):
    def test_exige_todos_os_casos_sem_pulos(self):
        completo = "\n".join(['ℹ tests 2', 'ℹ pass 2', 'ℹ fail 0', 'ℹ cancelled 0', 'ℹ skipped 0', 'ℹ todo 0'])
        self.assertTrue(mod.resultado_completo(completo, 2))
        self.assertFalse(mod.resultado_completo(completo, 3))
        self.assertFalse(mod.resultado_completo(completo.replace('ℹ skipped 0', 'ℹ skipped 1'), 2))
        self.assertFalse(mod.resultado_completo(completo.replace('ℹ todo 0', ''), 2))
        self.assertFalse(mod.resultado_completo(completo + '\nℹ pass 2', 2))

if __name__ == '__main__':
    unittest.main()
