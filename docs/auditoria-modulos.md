# Comparação sintática dos módulos

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Gerado por `node tools/auditar-modulos.mjs --origem <checkout> --saida docs/auditoria-modulos.md`.

Compara árvores sintáticas Babel sem posições, comentários ou representação literal. Igualdade sintática não prova equivalência de dependências, configuração ou fluxo. Testes são apenas imports textuais, não comprovação de cobertura.

| Módulo | Comparação sintática | Testes públicos com referência textual |
| --- | --- | --- |
| `achados.mjs` | Diferente; analisar comportamento | `revisao-core.test.mjs` |
| `aprendizados.mjs` | Diferente; analisar comportamento | `aprendizados-core.test.mjs` |
| `argv.mjs` | Igual na sintaxe | `argv-core.test.mjs` |
| `aval-humano.mjs` | Ausente | Nenhum identificado |
| `base.mjs` | Diferente; analisar comportamento | `base-cli.test.mjs`, `nucleo-contratos.test.mjs` |
| `cadeia.mjs` | Diferente; analisar comportamento | `cadeia-core.test.mjs` |
| `chave-humana.mjs` | Diferente; analisar comportamento | `aval-codex.test.mjs`, `chave-humana-core.test.mjs`, `desenho-contratos-codex.test.mjs`, `gate-execucao.test.mjs`, `gate-interrupcao-real.test.mjs`, `plano-codex.test.mjs`, `refazer-vermelho-codex.test.mjs`, `tools-obrigatorias-codex.test.mjs` |
| `comandos-cadeia.mjs` | Ausente | Nenhum identificado |
| `comandos.mjs` | Ausente | Nenhum identificado |
| `conjunto.mjs` | Igual na sintaxe | Nenhum identificado |
| `contrato-do-repo.mjs` | Diferente; analisar comportamento | `perfil-core.test.mjs` |
| `contrato.mjs` | Diferente; analisar comportamento | `contrato-historico.test.mjs`, `dispensa-historico.test.mjs`, `requisitos-historico.test.mjs` |
| `contratos.mjs` | Diferente; analisar comportamento | `contrato-e261.test.mjs`, `contratos-core.test.mjs`, `preservacao-historico.test.mjs`, `seletores-historico.test.mjs` |
| `custo-por-papel.mjs` | Diferente; analisar comportamento | `custo-por-papel.test.mjs` |
| `decisao.mjs` | Diferente; analisar comportamento | `decisao-core.test.mjs` |
| `decisoes-do-dono.mjs` | Diferente; analisar comportamento | `decisoes-historico.test.mjs` |
| `derivados.mjs` | Diferente; analisar comportamento | `derivados-core.test.mjs` |
| `desenhar.mjs` | Diferente; analisar comportamento | `desenho-sabotagem.test.mjs`, `historico-desenho.test.mjs` |
| `despacho.mjs` | Diferente; analisar comportamento | `despacho-core.test.mjs`, `seletores-historico.test.mjs` |
| `dispensa-de-fase.mjs` | Diferente; analisar comportamento | `dispensa-historico.test.mjs` |
| `escopo-da-entrega.mjs` | Diferente; analisar comportamento | `escopo-historico.test.mjs`, `nucleo-contratos.test.mjs` |
| `esqueleto.mjs` | Diferente; analisar comportamento | `base-empilhada-historico.test.mjs`, `perfil-core.test.mjs` |
| `estado.mjs` | Diferente; analisar comportamento | `abrir-codex.test.mjs`, `desenho-contratos-codex.test.mjs`, `estado-core.test.mjs`, `gate-cli.test.mjs`, `gate-execucao.test.mjs`, `gate-interrupcao-real.test.mjs`, `plano-codex.test.mjs`, `refazer-vermelho-codex.test.mjs`, `tools-obrigatorias-codex.test.mjs` |
| `evidencias.mjs` | Diferente; analisar comportamento | `escrita-atomica.test.mjs`, `evidencia-core.test.mjs`, `tools-obrigatorias-codex.test.mjs` |
| `faltando.mjs` | Igual na sintaxe | `faltando-core.test.mjs` |
| `git.mjs` | Diferente; analisar comportamento | `ambiente-arena.test.mjs`, `base-empilhada-historico.test.mjs`, `processo-core.test.mjs` |
| `grafo-do-diff.mjs` | Diferente; analisar comportamento | `independencia-alias.test.mjs` |
| `harness.mjs` | Diferente; analisar comportamento | `base-cli.test.mjs`, `harness-core.test.mjs` |
| `incremental.mjs` | Diferente; analisar comportamento | `incremental-core.test.mjs` |
| `independencia.mjs` | Diferente; analisar comportamento | `independencia-alias.test.mjs`, `nucleo-contratos.test.mjs` |
| `isolamento.mjs` | Diferente; analisar comportamento | `isolamento-core.test.mjs` |
| `laco.mjs` | Ausente | Nenhum identificado |
| `lente-microtask.mjs` | Diferente; analisar comportamento | `lente-core.test.mjs` |
| `lotes.mjs` | Diferente; analisar comportamento | `lotes-core.test.mjs` |
| `medicao-total.mjs` | Diferente; analisar comportamento | `estimativa-historica.test.mjs` |
| `medicao.mjs` | Diferente; analisar comportamento | `estimativa-historica.test.mjs`, `medicao-core.test.mjs` |
| `modo-de-trabalho.mjs` | Diferente; analisar comportamento | `historico-desenho.test.mjs` |
| `modo-execucao.mjs` | Diferente; analisar comportamento | `modo-execucao-core.test.mjs` |
| `modo.mjs` | Diferente; analisar comportamento | `modo-core.test.mjs` |
| `operacoes-de-arquivo.mjs` | Diferente; analisar comportamento | `operacoes-core.test.mjs` |
| `perfil.mjs` | Diferente; analisar comportamento | `escopo-historico.test.mjs`, `perfil-core.test.mjs` |
| `pre-checagem.mjs` | Diferente; analisar comportamento | `historico-pre-checagem.test.mjs`, `pre-checagem-core.test.mjs` |
| `preservacao.mjs` | Diferente; analisar comportamento | `preservacao-core.test.mjs`, `preservacao-historico.test.mjs` |
| `progresso.mjs` | Diferente; analisar comportamento | `progresso-core.test.mjs` |
| `refino.mjs` | Diferente; analisar comportamento | `refino-core.test.mjs` |
| `requisitos.mjs` | Diferente; analisar comportamento | `requisitos-historico.test.mjs` |
| `review-pr.mjs` | Diferente; analisar comportamento | `review-pr-core.test.mjs` |
| `revisao-humana.mjs` | Igual na sintaxe | `nucleo-contratos.test.mjs` |
| `revisao.mjs` | Diferente; analisar comportamento | `revisao-core.test.mjs` |
| `risco.mjs` | Diferente; analisar comportamento | `contrato-e261.test.mjs`, `modo.test.mjs` |
| `sabotagem.mjs` | Diferente; analisar comportamento | `desenho-sabotagem.test.mjs` |
| `saida-curta.mjs` | Diferente; analisar comportamento | `review-pr-core.test.mjs` |
| `texto.mjs` | Diferente; analisar comportamento | `review-pilha.test.mjs` |
| `valvulas.mjs` | Diferente; analisar comportamento | `valvulas-core.test.mjs` |
| `veredito.mjs` | Diferente; analisar comportamento | `veredito-core.test.mjs` |
| `vermelho.mjs` | Diferente; analisar comportamento | `evidencia-verde-final.test.mjs`, `plano-codex.test.mjs`, `vermelho-core.test.mjs` |
| `vizinhanca.mjs` | Igual na sintaxe | Nenhum identificado |
| `workflow-despacho.mjs` | Ausente | Nenhum identificado |
| `workflow-zambot.mjs` | Ausente | Nenhum identificado |
| `zambot.mjs` | Diferente; analisar comportamento | `lotes-core.test.mjs`, `revisao-core.test.mjs` |

Total: 60 módulos; 5 iguais na sintaxe, 49 diferentes e 6 ausentes. Impressão dos módulos presentes: `d2be8bd4b59209d8dd7c88076319362fa7859d66e57094b38631c086daa30fcd`.

As diferenças funcionais examinadas estão em [auditoria-diferencas.md](auditoria-diferencas.md). A ligação dos módulos ao ciclo completo continua pendente.
