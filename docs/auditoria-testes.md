# Auditoria dos arquivos de teste da origem

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Geração: `python3 tools/auditar-testes.py --origem <checkout> --saida docs/auditoria-testes.md`.

Inventário textual de arquivos versionados. A contagem de chamadas de teste é aproximada; imports dinâmicos, indiretos, padrões alternativos e dependências de skills podem não ser detectados. Menção a variáveis de mock antigas indica necessidade de revisão, não prova execução real. O [inventário por declaração](inventario-casos.md) identifica casos sintáticos sem afirmar execução. Somente o subconjunto explícito em `tools/testar-origem-selecionada.py` foi executado contra o núcleo público; nenhuma outra linha significa teste aprovado.

| Arquivo | Testes declarados (aprox.) | Imports locais ausentes | Indicadores | Situação |
| --- | ---: | --- | --- | --- |
| `_skill.mjs` | 0 | — | — | Auxiliar; adaptar consumidores |
| `a10-fatiaA.test.mjs` | 15 | `comandos.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `a10-fatiaB.test.mjs` | 17 | `aval-humano.mjs`, `comandos.mjs` | — | 6 casos E-274, E-281, E-282 e E-283 executados por extração literal controlada; demais casos pendentes |
| `a10-fatiaC.test.mjs` | 28 | `comandos.mjs` | referência a skills | 8 casos E-288 executados por extração literal controlada; demais casos pendentes |
| `a10-fatiaD.test.mjs` | 9 | — | referência a skills | Não executado neste levantamento |
| `arena-correcao1.test.mjs` | 20 | `comandos.mjs`, `laco.mjs` | mock do provedor anterior | 2 casos executados por extração literal controlada; demais casos pendentes |
| `arena-sem-commit.test.mjs` | 23 | `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | 6 casos executados por extração literal controlada; demais casos pendentes |
| `arena2-r1.test.mjs` | 30 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills, referência a fixtures | Não executado neste levantamento |
| `autoaprovacao.test.mjs` | 11 | `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `banco-e-leitura-fora.test.mjs` | 10 | `comandos-cadeia.mjs`, `comandos.mjs`, `workflow-despacho.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `base-empilhada.test.mjs` | 4 | — | — | Executado no subconjunto controlado; rever integração |
| `causas-e216.test.mjs` | 28 | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior | 4 casos isolados E-216 e E-239 executados por extração literal; teste de título diverge por HC-107; demais pendentes |
| `construir-sem-saida-e249.test.mjs` | 7 | `comandos-cadeia.mjs`, `comandos.mjs` | — | Não executado neste levantamento |
| `contornados-e241-e248.test.mjs` | 6 | `comandos.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `convergencia-f4.test.mjs` | 10 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior, referência a fixtures | 1 caso executado por extração literal controlada; demais casos pendentes |
| `correcao-20261102-g1.test.mjs` | 12 | `comandos.mjs` | mock do provedor anterior | 7 casos executados por extração literal controlada; demais casos pendentes |
| `correcao-20261102-g2.test.mjs` | 15 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior | 10 casos executados; 1 diverge deliberadamente por recusar describe e testes ignorados; demais pendentes |
| `correcao-20261102-g3.test.mjs` | 14 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `correcao-20261102-g4.test.mjs` | 15 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `correcao-20261102-g5.test.mjs` | 23 | `aval-humano.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `correcao2-fechamento.test.mjs` | 6 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `correcao2-fluxo.test.mjs` | 28 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills | 1 caso executado por extração literal controlada; demais casos pendentes |
| `correcao2-isolamento.test.mjs` | 33 | `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `correcao3.test.mjs` | 12 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior | 1 caso executado por extração literal controlada; demais casos pendentes |
| `correcao4.test.mjs` | 17 | `comandos.mjs` | mock do provedor anterior, referência a skills | 1 caso executado por extração literal controlada; demais casos pendentes |
| `despacho-workflow.test.mjs` | 12 | `workflow-despacho.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `eficiencia-lote5.test.mjs` | 15 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `erros-pendentes.test.mjs` | 28 | `comandos-cadeia.mjs`, `comandos.mjs` | — | 13 casos executados por extração literal controlada; demais casos pendentes |
| `fatia02-e255-e260.test.mjs` | 5 | `comandos.mjs` | mock do provedor anterior | 2 casos E-255 e E-257 executados por extração literal controlada; demais casos pendentes |
| `fatia03-e261-e264.test.mjs` | 4 | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a fixtures | Não executado neste levantamento |
| `fatia04-e265.test.mjs` | 5 | — | referência a fixtures | Executado no subconjunto controlado; rever integração |
| `fatia05-e266.test.mjs` | 2 | — | — | Executado no subconjunto controlado; rever integração |
| `fatia05-e267.test.mjs` | 3 | — | referência a fixtures | Executado no subconjunto controlado; rever integração |
| `fatia06-e268.test.mjs` | 2 | — | — | Executado no subconjunto controlado; rever integração |
| `fatia06-e269.test.mjs` | 4 | — | — | Executado no subconjunto controlado; rever integração |
| `fatia08-e273.test.mjs` | 2 | `comandos.mjs` | — | Não executado neste levantamento |
| `fatia09-e275.test.mjs` | 2 | — | — | Executado no subconjunto controlado; rever integração |
| `fatia09-e276.test.mjs` | 2 | `comandos.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `filho-e-medicao.test.mjs` | 32 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `fixtures/e262-desenhar-passada3.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/e265-desenhar-passada3.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/e265-desenhar-passada4.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/e267-desenhar-passada2.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/e267-desenhar-passada4.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/f4-achados.json` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `fixtures/skill-hii-antes-da-dieta.md` | — | — | Fixture | Conteúdo não publicado; avaliar uso nos testes |
| `isolamento-da-suite.test.mjs` | 2 | — | — | Não executado neste levantamento |
| `lab-1810.test.mjs` | 15 | `comandos.mjs` | — | Não executado neste levantamento |
| `lab-1910.test.mjs` | 12 | `comandos.mjs`, `laco.mjs` | — | Não executado neste levantamento |
| `lab-2010.test.mjs` | 17 | `aval-humano.mjs`, `workflow-zambot.mjs` | — | 6 casos executados por extração literal controlada; demais casos pendentes |
| `lote6.test.mjs` | 23 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills, referência a fixtures | 1 caso E-143 executado por extração literal controlada; teste de CLI e demais casos pendentes |
| `lote7.test.mjs` | 14 | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `lote8.test.mjs` | 11 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `lote9.test.mjs` | 6 | `comandos.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `motor.test.mjs` | 130 | `comandos.mjs` | — | 19 casos de independência, base, lentes e seleção de fases executados por extração literal controlada; demais casos pendentes |
| `pacote-qi-revisao.test.mjs` | 28 | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | 1 caso executado por extração literal controlada; demais casos pendentes |
| `pacote-qi.test.mjs` | 35 | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | 2 casos E-100 executados por extração literal controlada; demais casos pendentes |
| `propagacao-skills.test.mjs` | 8 | `comandos-cadeia.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |
| `rechecagem-lote3.test.mjs` | 11 | `aval-humano.mjs`, `comandos.mjs` | mock do provedor anterior, referência a skills | 1 caso executado por extração literal controlada; demais casos pendentes |
| `review-pr-apoio.test.mjs` | 35 | — | referência a skills | 1 caso de argumentos e válvulas executado por extração literal; fixture E-198 confrontada em teste adaptado; CLI integrada e demais casos pendentes |
| `review-pr-rodada.test.mjs` | 79 | — | referência a skills | 6 casos E-220 e 2 casos E-218 executados por extração literal controlada contra a triagem Codex; rodada e demais casos pendentes |
| `revisao-20261102.test.mjs` | 24 | `aval-humano.mjs`, `comandos.mjs` | mock do provedor anterior | Não executado neste levantamento |
| `revisao-humana.test.mjs` | 5 | — | — | Executado no subconjunto controlado; rever integração |
| `sem-aprovacao-de-valor.test.mjs` | 16 | `comandos.mjs`, `laco.mjs` | mock do provedor anterior, referência a skills | Não executado neste levantamento |

Total de arquivos versionados: 64. Reproduza os testes selecionados com `python3 tools/testar-origem-selecionada.py --origem <checkout>`.
