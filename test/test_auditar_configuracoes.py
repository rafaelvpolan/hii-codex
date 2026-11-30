import importlib.util
import unittest
from pathlib import Path

CAMINHO = Path(__file__).resolve().parent.parent / 'tools' / 'auditar-configuracoes.py'
espec = importlib.util.spec_from_file_location('auditar_configuracoes', CAMINHO)
mod = importlib.util.module_from_spec(espec)
espec.loader.exec_module(mod)


class ConfiguracoesTest(unittest.TestCase):
    def test_compara_valores_tipos_chaves_e_listas_sem_expor_valores(self):
        origem = {'z': [1, 2], 'a': {'s': 'segredo-antigo'}, 'removida': True, 'tipo': True}
        destino = {'z': [1, 3, 4], 'a': {'s': 'segredo-novo'}, 'adicionada': False, 'tipo': 1}
        resultado = mod.diferencas(origem, destino)
        self.assertEqual(resultado, ['$["a"]["s"] (valor)', '$["adicionada"] (adicionado)',
                                      '$["removida"] (removido)', '$["tipo"] (tipo)',
                                      '$["z"][1] (valor)', '$["z"] (quantidade)'])
        self.assertNotIn('segredo', str(resultado))
        self.assertEqual(mod.diferencas(origem, origem), [])


if __name__ == '__main__':
    unittest.main()
