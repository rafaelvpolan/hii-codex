import importlib.util
import unittest
from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'tools/testar-origem-selecionada.py'
spec = importlib.util.spec_from_file_location('origem_selecionada', path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class ResultadoTest(unittest.TestCase):
    def test_ambiente_nao_herda_capacidades_nem_opcoes_de_execucao(self):
        ambiente = mod.ambiente_controlado({'PATH': '/bin', 'HOME': '/real', 'AWS_ACCESS_KEY_ID': 'segredo',
            'SSH_AUTH_SOCK': '/real/ssh', 'PYTHONPATH': '/real/python', 'LD_PRELOAD': '/real/lib',
            'MOTOR_HOME': '/real/motor', 'GIT_CONFIG_GLOBAL': '/real/git'}, Path('/tmp/isolado'))
        self.assertEqual(ambiente['PATH'], '/bin')
        self.assertEqual(ambiente['MOTOR_HOME'], str(Path('/tmp/isolado') / 'motor'))
        self.assertEqual(ambiente['XDG_CONFIG_HOME'], str(Path('/tmp/isolado') / 'home' / '.config'))
        for chave in ('AWS_ACCESS_KEY_ID', 'SSH_AUTH_SOCK', 'PYTHONPATH', 'LD_PRELOAD'):
            self.assertNotIn(chave, ambiente)
        self.assertNotEqual(ambiente['GIT_CONFIG_GLOBAL'], '/real/git')

    def test_exige_todos_os_casos_sem_pulos(self):
        completo = "\n".join(['ℹ tests 2', 'ℹ pass 2', 'ℹ fail 0', 'ℹ cancelled 0', 'ℹ skipped 0', 'ℹ todo 0'])
        self.assertTrue(mod.resultado_completo(completo, 2))
        self.assertFalse(mod.resultado_completo(completo, 3))
        self.assertFalse(mod.resultado_completo(completo.replace('ℹ skipped 0', 'ℹ skipped 1'), 2))
        self.assertFalse(mod.resultado_completo(completo.replace('ℹ todo 0', ''), 2))
        self.assertFalse(mod.resultado_completo(completo + '\nℹ pass 2', 2))

if __name__ == '__main__':
    unittest.main()
