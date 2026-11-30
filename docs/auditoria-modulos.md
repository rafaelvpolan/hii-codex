# Comparação sintática dos módulos

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Comparação das árvores sintáticas de JavaScript reimpressas pelo TypeScript sem comentários; importações, declarações e literais permanecem. A [análise das diferenças](auditoria-diferencas.md) registra os primeiros módulos examinados. Igualdade sintática não comprova equivalência de dependências, configuração nem execução do ciclo. Os testes listados importam o módulo e exigem análise de cobertura funcional.

| Módulo | Resultado da comparação | Testes públicos que importam o módulo |
| --- | --- | --- |
| `achados.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `aprendizados.mjs` | Diferente; revisar | `aprendizados-core.test.mjs` |
| `argv.mjs` | Igual sem comentários | `argv-core.test.mjs` |
| `aval-humano.mjs` | Ausente | Nenhum import direto identificado |
| `base.mjs` | Igual sem comentários | `nucleo-contratos.test.mjs` |
| `cadeia.mjs` | Diferente; revisar | `cadeia-core.test.mjs` |
| `chave-humana.mjs` | Diferente; revisar | `chave-humana-core.test.mjs` |
| `comandos-cadeia.mjs` | Ausente | Nenhum import direto identificado |
| `comandos.mjs` | Ausente | Nenhum import direto identificado |
| `conjunto.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `contrato-do-repo.mjs` | Diferente; revisar | `perfil-core.test.mjs` |
| `contrato.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `contratos.mjs` | Diferente; revisar | Nenhum import direto identificado |
| `custo-por-papel.mjs` | Diferente; revisar | `custo-por-papel.test.mjs` |
| `decisao.mjs` | Diferente; revisar | `decisao-core.test.mjs` |
| `decisoes-do-dono.mjs` | Diferente; revisar | `decisoes-historico.test.mjs` |
| `derivados.mjs` | Diferente; revisar | `derivados-core.test.mjs` |
| `desenhar.mjs` | Diferente; revisar | `desenho-sabotagem.test.mjs` |
| `despacho.mjs` | Diferente; revisar | Nenhum import direto identificado |
| `dispensa-de-fase.mjs` | Diferente; revisar | `dispensa-historico.test.mjs` |
| `escopo-da-entrega.mjs` | Diferente; revisar | `nucleo-contratos.test.mjs` |
| `esqueleto.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `estado.mjs` | Diferente; revisar | `estado-core.test.mjs` |
| `evidencias.mjs` | Diferente; revisar | `escrita-atomica.test.mjs`, `evidencia-core.test.mjs` |
| `faltando.mjs` | Igual sem comentários | `faltando-core.test.mjs` |
| `git.mjs` | Diferente; revisar | `ambiente-arena.test.mjs`, `processo-core.test.mjs` |
| `grafo-do-diff.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `harness.mjs` | Diferente; revisar | `harness-core.test.mjs` |
| `incremental.mjs` | Diferente; revisar | `incremental-core.test.mjs` |
| `independencia.mjs` | Igual sem comentários | `nucleo-contratos.test.mjs` |
| `isolamento.mjs` | Diferente; revisar | `isolamento-core.test.mjs` |
| `laco.mjs` | Ausente | Nenhum import direto identificado |
| `lente-microtask.mjs` | Diferente; revisar | `lente-core.test.mjs` |
| `lotes.mjs` | Diferente; revisar | `lotes-core.test.mjs` |
| `medicao-total.mjs` | Diferente; parcial | `estimativa-historica.test.mjs` |
| `medicao.mjs` | Diferente; revisar | `medicao-core.test.mjs` |
| `modo-de-trabalho.mjs` | Diferente; revisar | Nenhum import direto identificado |
| `modo-execucao.mjs` | Diferente; revisar | `modo-execucao-core.test.mjs` |
| `modo.mjs` | Diferente; revisar | `modo-core.test.mjs`, `modo.test.mjs` |
| `operacoes-de-arquivo.mjs` | Diferente; revisar | `operacoes-core.test.mjs` |
| `perfil.mjs` | Diferente; revisar | `ambiente-arena.test.mjs`, `executar-arena.test.mjs`, `perfil-arena.test.mjs`, `perfil-core.test.mjs` |
| `pre-checagem.mjs` | Diferente; revisar | `pre-checagem-core.test.mjs` |
| `preservacao.mjs` | Diferente; revisar | `preservacao-core.test.mjs`, `preservacao-historico.test.mjs` |
| `progresso.mjs` | Diferente; revisar | `progresso-core.test.mjs` |
| `refino.mjs` | Diferente; revisar | `refino-core.test.mjs` |
| `requisitos.mjs` | Diferente; revisar | `requisitos-historico.test.mjs` |
| `review-pr.mjs` | Diferente; revisar | `review-pr-core.test.mjs` |
| `revisao-humana.mjs` | Igual sem comentários | `nucleo-contratos.test.mjs` |
| `revisao.mjs` | Diferente; revisar | `revisao-core.test.mjs` |
| `risco.mjs` | Diferente; revisar | `modo.test.mjs` |
| `sabotagem.mjs` | Igual sem comentários | `desenho-sabotagem.test.mjs` |
| `saida-curta.mjs` | Igual sem comentários | `review-pr-core.test.mjs` |
| `texto.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `valvulas.mjs` | Diferente; revisar | `valvulas-core.test.mjs` |
| `veredito.mjs` | Diferente; revisar | `veredito-core.test.mjs` |
| `vermelho.mjs` | Diferente; revisar | `vermelho-core.test.mjs` |
| `vizinhanca.mjs` | Igual sem comentários | Nenhum import direto identificado |
| `workflow-despacho.mjs` | Ausente | Nenhum import direto identificado |
| `workflow-zambot.mjs` | Ausente | Nenhum import direto identificado |
| `zambot.mjs` | Diferente; revisar | `lotes-core.test.mjs`, `revisao-core.test.mjs` |

Resultado: 14 iguais sem comentários, 38 diferentes e 8 ausentes, após as adaptações de contratos, requisitos, decisões, detecção de testes, teto, dispensa e preservação. Os resultados dizem respeito ao conteúdo, não à suficiência dos testes ou à integração.
