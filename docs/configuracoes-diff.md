# Diferenças estruturais das configurações

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Gerado por `python3 tools/auditar-configuracoes.py --origem <checkout> --saida docs/configuracoes-diff.md`.

Os caminhos apontam campos alterados sem copiar valores. Índices de listas são posicionais; igualdade de JSON não prova uso no ciclo. A interpretação e os demais arquivos estão em [auditoria das configurações](auditoria-configuracoes.md).

| Arquivo | Campos diferentes |
| --- | --- |
| `cadeia.json` | Nenhum |
| `especialistas.json` | `$["perfisDasLentes"]["_porque"] (removido)`, `$["perfisDeExecucao"]["_porque"] (removido)`, `$["perfisDeExecucao"]["executor"]["modelo"] (valor)`, `$["perfisDeExecucao"]["juiz"]["modelo"] (valor)`, `$["perfisDeExecucao"]["leitor"]["modelo"] (valor)`, `$["perfisDeExecucao"]["reparo"]["_porque"] (removido)`, `$["perfisDeExecucao"]["reparo"]["modelo"] (valor)`, `$["perfisDeExecucao"]["revisor"]["_porque"] (removido)`, `$["perfisDeExecucao"]["revisor"]["modelo"] (valor)`, `$["perfisDeExecucao"]["revisor-correcao"]["_porque"] (removido)`, `$["perfisDeExecucao"]["revisor-correcao"]["modelo"] (valor)`, `$["sobre"] (valor)` |
| `perfis.json` | `$["perfis"][0]["sobre"] (valor)` |
| `review-criteria.json` | `$["criterios"][10]["checa"] (valor)`, `$["criterios"][10]["titulo"] (valor)`, `$["criterios"][11]["checa"] (valor)`, `$["criterios"][11]["titulo"] (valor)`, `$["sobre"] (valor)` |
