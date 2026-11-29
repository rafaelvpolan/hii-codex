# Referências explícitas das entradas históricas

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Impressão dos módulos públicos: `34ac9e85192952fb097a9121f0dc3c778aaa9b6f62ba9920339780040dfd5b55`. Geração: `python3 tools/auditar-entradas.py --origem <checkout> --saida docs/referencias-historico.md`.

Cada linha aponta ao registro original sem copiar seu conteúdo. Módulos são nomes literais mencionados na própria seção; testes são arquivos que mencionam o ID em qualquer lugar. Essas associações podem omitir dependências e conter referências indiretas ou históricas. Arquivo presente não comprova equivalência funcional. Consulte a origem e os testes antes de classificar uma melhoria como portada.

| Entrada na origem | Módulos citados | Ausentes no núcleo público | Testes de origem que mencionam o ID |
| --- | --- | --- | --- |
| [E-289](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L16) | — | — | — |
| [E-288](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L21) | `contrato.mjs`, `preservacao.mjs`, `requisitos.mjs` | — | `a10-fatiaC.test.mjs` |
| [E-287](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L28) | — | — | `a10-fatiaC.test.mjs`, `arena-sem-commit.test.mjs` |
| [E-286](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L35) | `modo-de-trabalho.mjs` | — | `a10-fatiaA.test.mjs` |
| [E-285](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L42) | `revisao.mjs` | — | `a10-fatiaC.test.mjs` |
| [E-284](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L49) | `comandos-cadeia.mjs`, `medicao-total.mjs` | `comandos-cadeia.mjs`, `medicao-total.mjs` | `a10-fatiaC.test.mjs` |
| [E-283](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L56) | `aval-humano.mjs`, `comandos.mjs`, `decisoes-do-dono.mjs` | `aval-humano.mjs`, `comandos.mjs` | `a10-fatiaB.test.mjs` |
| [E-282](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L63) | `derivados.mjs` | — | `a10-fatiaB.test.mjs` |
| [E-281](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L69) | `contrato.mjs`, `dispensa-de-fase.mjs` | — | `a10-fatiaB.test.mjs` |
| [E-280](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L75) | `risco.mjs` | — | `a10-fatiaA.test.mjs` |
| [E-279](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L80) | `argv.mjs`, `comandos.mjs` | `comandos.mjs` | `a10-fatiaA.test.mjs` |
| [E-278](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L86) | `comandos.mjs`, `git.mjs` | `comandos.mjs` | `a10-fatiaA.test.mjs` |
| [E-276](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L92) | `comandos.mjs` | `comandos.mjs` | `fatia09-e276.test.mjs` |
| [E-275](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L97) | `pre-checagem.mjs` | — | `fatia09-e275.test.mjs` |
| [E-274](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L102) | `comandos.mjs`, `escopo-da-entrega.mjs`, `perfil.mjs` | `comandos.mjs` | `a10-fatiaB.test.mjs` |
| [E-273](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L107) | `comandos.mjs`, `laco.mjs` | `comandos.mjs`, `laco.mjs` | `fatia08-e273.test.mjs` |
| [E-272](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L112) | `comandos-cadeia.mjs`, `pre-checagem.mjs` | `comandos-cadeia.mjs` | `fatia06-e269.test.mjs` |
| [E-271](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L118) | `contratos.mjs`, `preservacao.mjs` | — | `a10-fatiaB.test.mjs` |
| [E-270](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L125) | `contratos.mjs` | — | `a10-fatiaB.test.mjs` |
| [E-269](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L133) | `comandos-cadeia.mjs`, `pre-checagem.mjs` | `comandos-cadeia.mjs` | `fatia06-e269.test.mjs` |
| [E-268](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L138) | `comandos.mjs`, `modo-de-trabalho.mjs` | `comandos.mjs` | `fatia06-e268.test.mjs` |
| [E-267](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L143) | `desenhar.mjs` | — | `fatia05-e267.test.mjs` |
| [E-266](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L148) | `desenhar.mjs` | — | `fatia05-e266.test.mjs` |
| [E-265](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L153) | `desenhar.mjs` | — | `fatia04-e265.test.mjs` |
| [E-264](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L158) | `aval-humano.mjs`, `comandos.mjs`, `estado.mjs` | `aval-humano.mjs`, `comandos.mjs` | `arena-sem-commit.test.mjs`, `fatia03-e261-e264.test.mjs` |
| [E-263](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L163) | `argv.mjs`, `estado.mjs`, `laco.mjs` | `laco.mjs` | `fatia03-e261-e264.test.mjs` |
| [E-262](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L168) | `desenhar.mjs` | — | `fatia03-e261-e264.test.mjs`, `fatia04-e265.test.mjs` |
| [E-261](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L173) | `contratos.mjs` | — | `fatia03-e261-e264.test.mjs` |
| [E-260](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L179) | `comandos.mjs`, `derivados.mjs` | `comandos.mjs` | `fatia02-e255-e260.test.mjs` |
| [E-259](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L184) | `desenhar.mjs` | — | `fatia02-e255-e260.test.mjs` |
| [E-258](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L189) | `comandos.mjs`, `preservacao.mjs` | `comandos.mjs` | `fatia02-e255-e260.test.mjs` |
| [E-257](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L194) | `contratos.mjs`, `risco.mjs` | — | `fatia02-e255-e260.test.mjs` |
| [E-256](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L200) | `derivados.mjs` | — | `construir-sem-saida-e249.test.mjs` |
| [E-255](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L206) | `contratos.mjs` | — | `fatia02-e255-e260.test.mjs` |
| [E-254](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L212) | — | — | `construir-sem-saida-e249.test.mjs` |
| [E-253](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L218) | `comandos.mjs` | `comandos.mjs` | `construir-sem-saida-e249.test.mjs` |
| [E-252](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L225) | `review-pr.mjs` | — | — |
| [E-251](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L231) | — | — | — |
| [E-250](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L237) | `medicao-total.mjs` | `medicao-total.mjs` | `a10-fatiaC.test.mjs` |
| [E-249](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L243) | `comandos-cadeia.mjs`, `comandos.mjs`, `pre-checagem.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `construir-sem-saida-e249.test.mjs` |
| [E-248](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L250) | `contrato.mjs` | — | `contornados-e241-e248.test.mjs` |
| [E-247](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L257) | `comandos.mjs`, `vermelho.mjs` | `comandos.mjs` | `contornados-e241-e248.test.mjs` |
| [E-246](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L264) | `vermelho.mjs` | — | `contornados-e241-e248.test.mjs` |
| [E-245](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L271) | `comandos.mjs`, `harness.mjs` | `comandos.mjs` | `contornados-e241-e248.test.mjs` |
| [E-244](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L278) | `contrato.mjs` | — | `contornados-e241-e248.test.mjs` |
| [E-243](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L285) | — | — | `construir-sem-saida-e249.test.mjs` |
| [E-242](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L292) | `operacoes-de-arquivo.mjs` | — | `construir-sem-saida-e249.test.mjs` |
| [E-241](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L299) | `contratos.mjs` | — | `contornados-e241-e248.test.mjs` |
| [E-211](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L306) | `medicao.mjs`, `valvulas.mjs` | `valvulas.mjs` | `a10-fatiaC.test.mjs` |
| [E-210](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L313) | `comandos-cadeia.mjs`, `pre-checagem.mjs` | `comandos-cadeia.mjs` | `a10-fatiaC.test.mjs` |
| [E-209](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L321) | `contratos.mjs` | — | `a10-fatiaB.test.mjs` |
| [E-207](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L329) | `comandos.mjs`, `despacho.mjs` | `comandos.mjs` | `a10-fatiaB.test.mjs` |
| [E-236](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L343) | `saida-curta.mjs` | — | `arena2-r1.test.mjs` |
| [E-235](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L350) | `modo-de-trabalho.mjs`, `modo.mjs`, `risco.mjs` | — | — |
| [E-234](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L357) | — | — | — |
| [E-233](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L364) | — | — | `arena2-r1.test.mjs` |
| [E-240](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L371) | — | — | — |
| [E-239](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L376) | `preservacao.mjs` | — | `causas-e216.test.mjs` |
| [E-238](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L382) | `contratos.mjs` | — | `correcao-20261102-g1.test.mjs` |
| [E-237](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L387) | — | — | — |
| [E-232](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L392) | — | — | `review-pr-rodada.test.mjs` |
| [E-231](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L399) | — | — | `review-pr-rodada.test.mjs` |
| [E-230](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L406) | — | — | `review-pr-rodada.test.mjs` |
| [E-229](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L413) | — | — | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` |
| [E-228](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L420) | — | — | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` |
| [E-227](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L426) | — | — | `review-pr-rodada.test.mjs` |
| [E-226](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L433) | — | — | `review-pr-rodada.test.mjs` |
| [E-225](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L440) | — | — | `review-pr-rodada.test.mjs` |
| [E-224](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L447) | — | — | `review-pr-apoio.test.mjs` |
| [E-223](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L454) | — | — | `review-pr-rodada.test.mjs` |
| [E-222](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L461) | — | — | `review-pr-rodada.test.mjs` |
| [E-221](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L468) | — | — | `review-pr-rodada.test.mjs` |
| [E-220](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L475) | `risco.mjs` | — | `review-pr-rodada.test.mjs` |
| [E-219](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L482) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | — |
| [E-217](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L491) | `laco.mjs` | `laco.mjs` | `causas-e216.test.mjs`, `correcao2-fluxo.test.mjs` |
| [E-216](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L510) | `comandos-cadeia.mjs`, `comandos.mjs`, `decisoes-do-dono.mjs`, `desenhar.mjs`, `laco.mjs`, `operacoes-de-arquivo.mjs`, `preservacao.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` | `causas-e216.test.mjs`, `correcao-20261102-g2.test.mjs`, `filho-e-medicao.test.mjs`, `lab-2010.test.mjs` |
| [E-215](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L541) | `comandos-cadeia.mjs`, `comandos.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `causas-e216.test.mjs` |
| [E-214](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L558) | `aval-humano.mjs` | `aval-humano.mjs` | `causas-e216.test.mjs` |
| [E-218](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L577) | — | — | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` |
| [E-208](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L584) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | `causas-e216.test.mjs` |
| [E-212](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L592) | `comandos.mjs`, `laco.mjs` | `comandos.mjs`, `laco.mjs` | `sem-aprovacao-de-valor.test.mjs` |
| [E-213](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L608) | — | — | `review-pr-apoio.test.mjs` |
| [E-206](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L616) | — | — | `causas-e216.test.mjs`, `correcao-20261102-g1.test.mjs`, `correcao-20261102-g3.test.mjs`, `correcao-20261102-g5.test.mjs`, `despacho-workflow.test.mjs`, `erros-pendentes.test.mjs`, `isolamento-da-suite.test.mjs`, `review-pr-apoio.test.mjs`, `revisao-20261102.test.mjs` |
| [E-205](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L623) | — | — | — |
| [E-192](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L630) | — | — | `review-pr-apoio.test.mjs` |
| [E-193](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L637) | — | — | `review-pr-apoio.test.mjs` |
| [E-194](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L650) | — | — | `review-pr-apoio.test.mjs` |
| [E-195](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L662) | — | — | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` |
| [E-196](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L669) | — | — | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` |
| [E-197](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L676) | `argv.mjs`, `comandos.mjs`, `review-pr.mjs`, `valvulas.mjs` | `comandos.mjs`, `valvulas.mjs` | `review-pr-apoio.test.mjs` |
| [E-198](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L683) | — | — | `review-pr-apoio.test.mjs` |
| [E-199](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L690) | — | — | `review-pr-apoio.test.mjs` |
| [E-200](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L701) | — | — | `review-pr-apoio.test.mjs` |
| [E-201](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L713) | — | — | `review-pr-apoio.test.mjs` |
| [E-202](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L723) | — | — | `review-pr-apoio.test.mjs` |
| [E-203](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L730) | — | — | `review-pr-apoio.test.mjs` |
| [E-204](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L742) | — | — | `review-pr-apoio.test.mjs` |
| [E-191](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L753) | `laco.mjs`, `modo.mjs` | `laco.mjs` | `lote6.test.mjs` |
| [E-190](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L759) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | — |
| [E-171](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L765) | `contratos.mjs` | — | `correcao-20261102-g1.test.mjs` |
| [E-189](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L778) | `comandos-cadeia.mjs`, `comandos.mjs`, `desenhar.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `lab-1910.test.mjs`, `lote6.test.mjs` |
| [E-186](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L799) | `aprendizados.mjs`, `estado.mjs`, `progresso.mjs` | — | — |
| [E-187](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L804) | — | — | — |
| [E-188](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L808) | `harness.mjs` | — | — |
| [E-185](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L816) | — | — | `correcao-20261102-g2.test.mjs` |
| [E-184](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L826) | — | — | `correcao-20261102-g1.test.mjs` |
| [E-183](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L837) | `escopo-da-entrega.mjs` | — | `correcao-20261102-g2.test.mjs` |
| [E-182](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L844) | — | — | `correcao-20261102-g1.test.mjs` |
| [E-181](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L859) | `contratos.mjs` | — | `correcao-20261102-g1.test.mjs`, `revisao-20261102.test.mjs` |
| [E-180](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L879) | `lotes.mjs` | — | `lab-2010.test.mjs` |
| [E-179](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L892) | `comandos.mjs` | `comandos.mjs` | `arena-sem-commit.test.mjs` |
| [E-178](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L904) | `workflow-despacho.mjs`, `workflow-zambot.mjs` | `workflow-despacho.mjs`, `workflow-zambot.mjs` | — |
| [E-177](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L919) | `aval-humano.mjs`, `vermelho.mjs` | `aval-humano.mjs` | `lab-2010.test.mjs` |
| [E-176](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L943) | `comandos-cadeia.mjs`, `comandos.mjs`, `desenhar.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `lab-2010.test.mjs` |
| [E-175](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L964) | `aval-humano.mjs`, `medicao.mjs` | `aval-humano.mjs` | `lab-2010.test.mjs` |
| [E-174](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L981) | `contratos.mjs` | — | `lab-2010.test.mjs` |
| [E-172](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1000) | `achados.mjs`, `comandos.mjs`, `zambot.mjs` | `comandos.mjs` | `correcao-20261102-g4.test.mjs`, `lab-1910.test.mjs` |
| [E-170](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1024) | `comandos-cadeia.mjs`, `comandos.mjs`, `escopo-da-entrega.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `lab-1910.test.mjs` |
| [E-169](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1045) | `comandos-cadeia.mjs`, `desenhar.mjs`, `valvulas.mjs` | `comandos-cadeia.mjs`, `valvulas.mjs` | `correcao-20261102-g4.test.mjs`, `lab-1910.test.mjs` |
| [E-168](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1066) | — | — | `correcao-20261102-g1.test.mjs` |
| [E-159](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1082) | — | — | `correcao-20261102-g3.test.mjs` |
| [E-158](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1095) | — | — | `arena-correcao1.test.mjs`, `correcao-20261102-g4.test.mjs`, `revisao-20261102.test.mjs` |
| [E-157](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1106) | — | — | `correcao-20261102-g3.test.mjs`, `fatia06-e269.test.mjs` |
| [E-149](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1116) | — | — | `correcao-20261102-g2.test.mjs` |
| [E-130](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1126) | — | — | `correcao-20261102-g5.test.mjs`, `fatia03-e261-e264.test.mjs` |
| [E-124](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1138) | `comandos.mjs` | `comandos.mjs` | `correcao-20261102-g4.test.mjs`, `propagacao-skills.test.mjs` |
| [E-121](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1149) | — | — | `correcao-20261102-g5.test.mjs` |
| [E-120](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1165) | — | — | `correcao-20261102-g3.test.mjs` |
| [E-119](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1176) | `risco.mjs` | — | `correcao-20261102-g2.test.mjs` |
| [E-118](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1184) | — | — | `correcao-20261102-g2.test.mjs`, `revisao-20261102.test.mjs` |
| [E-104](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1194) | — | — | `correcao-20261102-g4.test.mjs` |
| [E-38](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1207) | — | — | `correcao-20261102-g5.test.mjs` |
| [E-81](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1217) | — | — | `correcao-20261102-g3.test.mjs`, `correcao-20261102-g4.test.mjs` |
| [E-82](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1229) | — | — | `correcao-20261102-g5.test.mjs` |
| [E-173](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1238) | `contratos.mjs` | — | — |
| [E-167](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1263) | `comandos-cadeia.mjs`, `comandos.mjs`, `harness.mjs`, `lente-microtask.mjs`, `revisao.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `banco-e-leitura-fora.test.mjs` |
| [E-166](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1288) | `comandos-cadeia.mjs`, `comandos.mjs`, `pre-checagem.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `lab-1810.test.mjs` |
| [E-165](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1305) | `comandos.mjs`, `contrato.mjs` | `comandos.mjs` | `lab-1810.test.mjs` |
| [E-164](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1321) | `cadeia.mjs`, `comandos-cadeia.mjs`, `contrato.mjs`, `valvulas.mjs`, `workflow-despacho.mjs` | `comandos-cadeia.mjs`, `valvulas.mjs`, `workflow-despacho.mjs` | `banco-e-leitura-fora.test.mjs`, `lab-1810.test.mjs` |
| [E-163](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1358) | `comandos.mjs` | `comandos.mjs` | `lab-1810.test.mjs` |
| [E-162](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1373) | `contratos.mjs` | — | `lab-1810.test.mjs`, `lab-1910.test.mjs` |
| [E-161](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1397) | `contratos.mjs` | — | `lote9.test.mjs` |
| [E-160](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1450) | `cadeia.mjs`, `contratos.mjs` | — | `lote8.test.mjs`, `lote9.test.mjs`, `pacote-qi.test.mjs` |
| [E-156](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1533) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | `lote7.test.mjs` |
| [E-155](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1544) | — | — | `lote7.test.mjs` |
| [E-154](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1552) | — | — | `lote7.test.mjs` |
| [E-153](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1562) | — | — | `lote7.test.mjs`, `revisao-20261102.test.mjs` |
| [E-152](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1582) | — | — | `lote7.test.mjs` |
| [E-151](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1604) | `risco.mjs` | — | `lote7.test.mjs` |
| [E-150](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1655) | — | — | `lote6.test.mjs` |
| [E-148](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1669) | `saida-curta.mjs` | — | `lote6.test.mjs` |
| [E-147](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1686) | `laco.mjs` | `laco.mjs` | `lote6.test.mjs` |
| [E-146](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1710) | `modo.mjs` | — | `lote6.test.mjs` |
| [E-145](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1719) | `desenhar.mjs` | — | `lote6.test.mjs` |
| [E-144](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1728) | `comandos.mjs` | `comandos.mjs` | `lote6.test.mjs` |
| [E-143](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1737) | `saida-curta.mjs` | — | `lote6.test.mjs` |
| [E-142](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1752) | — | — | `filho-e-medicao.test.mjs`, `lote6.test.mjs` |
| [E-135](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1770) | `achados.mjs` | — | `convergencia-f4.test.mjs`, `lote6.test.mjs` |
| [E-141](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1814) | — | — | `eficiencia-lote5.test.mjs` |
| [E-140](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1829) | `custo-por-papel.mjs` | — | `eficiencia-lote5.test.mjs` |
| [E-139](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1841) | `laco.mjs` | `laco.mjs` | `arena-sem-commit.test.mjs`, `correcao2-fluxo.test.mjs`, `eficiencia-lote5.test.mjs`, `lote7.test.mjs`, `pacote-qi.test.mjs` |
| [E-138](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1860) | `desenhar.mjs` | — | `eficiencia-lote5.test.mjs` |
| [E-137](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1874) | `despacho.mjs` | — | `eficiencia-lote5.test.mjs`, `filho-e-medicao.test.mjs` |
| [E-136](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1888) | `comandos.mjs`, `incremental.mjs` | `comandos.mjs` | `eficiencia-lote5.test.mjs` |
| [E-131](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1923) | `comandos.mjs` | `comandos.mjs` | `convergencia-f4.test.mjs` |
| [E-132](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1949) | `comandos-cadeia.mjs`, `harness.mjs` | `comandos-cadeia.mjs` | `convergencia-f4.test.mjs` |
| [E-133](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1966) | `achados.mjs` | — | `convergencia-f4.test.mjs` |
| [E-134](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L1982) | `comandos.mjs` | `comandos.mjs` | `convergencia-f4.test.mjs` |
| [E-125](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2009) | `aval-humano.mjs` | `aval-humano.mjs` | `rechecagem-lote3.test.mjs` |
| [E-126](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2034) | `aval-humano.mjs` | `aval-humano.mjs` | `rechecagem-lote3.test.mjs` |
| [E-127](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2048) | `zambot.mjs` | — | `rechecagem-lote3.test.mjs` |
| [E-128](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2063) | `aval-humano.mjs` | `aval-humano.mjs` | `rechecagem-lote3.test.mjs` |
| [E-129](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2076) | — | — | `propagacao-skills.test.mjs`, `rechecagem-lote3.test.mjs` |
| [E-122](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2098) | `risco.mjs` | — | `propagacao-skills.test.mjs` |
| [E-123](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2125) | `comandos-cadeia.mjs`, `comandos.mjs`, `refino.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `propagacao-skills.test.mjs` |
| [E-105](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2158) | `independencia.mjs`, `texto.mjs` | — | `pacote-qi-revisao.test.mjs` |
| [E-106](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2172) | `risco.mjs` | — | `pacote-qi-revisao.test.mjs` |
| [E-107](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2186) | `comandos.mjs` | `comandos.mjs` | `pacote-qi-revisao.test.mjs` |
| [E-108](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2204) | `aval-humano.mjs` | `aval-humano.mjs` | `pacote-qi-revisao.test.mjs` |
| [E-109](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2232) | — | — | `pacote-qi-revisao.test.mjs` |
| [E-110](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2248) | `comandos-cadeia.mjs`, `comandos.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | `pacote-qi-revisao.test.mjs` |
| [E-111](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2256) | `comandos.mjs` | `comandos.mjs` | `pacote-qi-revisao.test.mjs` |
| [E-112](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2267) | `zambot.mjs` | — | `pacote-qi-revisao.test.mjs` |
| [E-113](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2279) | `comandos.mjs` | `comandos.mjs` | `pacote-qi-revisao.test.mjs` |
| [E-114](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2288) | — | — | `pacote-qi-revisao.test.mjs` |
| [E-115](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2300) | `aprendizados.mjs` | — | `pacote-qi-revisao.test.mjs` |
| [E-116](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2309) | `comandos.mjs` | `comandos.mjs` | `correcao-20261102-g3.test.mjs`, `pacote-qi-revisao.test.mjs` |
| [E-117](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2324) | — | — | `pacote-qi-revisao.test.mjs` |
| [E-95](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2351) | `comandos.mjs`, `vermelho.mjs` | `comandos.mjs` | `pacote-qi.test.mjs` |
| [E-96](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2385) | `comandos.mjs`, `valvulas.mjs` | `comandos.mjs`, `valvulas.mjs` | `pacote-qi.test.mjs` |
| [E-97](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2410) | `aval-humano.mjs`, `comandos.mjs` | `aval-humano.mjs`, `comandos.mjs` | `pacote-qi.test.mjs` |
| [E-98](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2451) | `zambot.mjs` | — | `pacote-qi.test.mjs` |
| [E-99](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2479) | `comandos.mjs`, `lente-microtask.mjs` | `comandos.mjs` | `pacote-qi.test.mjs` |
| [E-100](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2501) | `conjunto.mjs`, `grafo-do-diff.mjs`, `lotes.mjs` | — | `correcao4.test.mjs`, `pacote-qi.test.mjs` |
| [E-101](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2522) | `risco.mjs` | — | `pacote-qi.test.mjs` |
| [E-102](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2546) | `aprendizados.mjs`, `comandos.mjs` | `comandos.mjs` | `pacote-qi.test.mjs` |
| [E-103](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2564) | `zambot.mjs` | — | `pacote-qi.test.mjs` |
| [E-89](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2583) | `comandos.mjs`, `vermelho.mjs` | `comandos.mjs` | `correcao4.test.mjs` |
| [E-90](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2598) | `comandos.mjs`, `vermelho.mjs` | `comandos.mjs` | `correcao4.test.mjs` |
| [E-91](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2617) | `lotes.mjs` | — | `correcao4.test.mjs` |
| [E-92](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2635) | `evidencias.mjs` | — | `correcao4.test.mjs` |
| [E-93](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2648) | — | — | `correcao4.test.mjs` |
| [E-94](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2660) | `vermelho.mjs` | — | — |
| [E-83](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2674) | `harness.mjs` | — | `correcao3.test.mjs` |
| [E-84](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2708) | `vermelho.mjs` | — | `correcao3.test.mjs` |
| [E-85](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2722) | `cadeia.mjs` | — | `correcao3.test.mjs` |
| [E-86](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2732) | — | — | `correcao3.test.mjs` |
| [E-87](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2741) | — | — | `correcao3.test.mjs` |
| [E-88](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2748) | — | — | `correcao3.test.mjs` |
| [E-75](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2761) | `comandos.mjs` | `comandos.mjs` | `arena-correcao1.test.mjs`, `correcao2-fechamento.test.mjs` |
| [E-76](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2769) | — | — | `correcao2-fechamento.test.mjs` |
| [E-77](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2779) | `medicao.mjs` | — | `correcao2-fechamento.test.mjs` |
| [E-78](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2786) | — | — | `correcao2-fechamento.test.mjs` |
| [E-79](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2794) | `laco.mjs` | `laco.mjs` | `correcao2-fechamento.test.mjs`, `correcao2-fluxo.test.mjs` |
| [E-80](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2806) | `comandos.mjs` | `comandos.mjs` | `correcao2-fechamento.test.mjs` |
| [E-60](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2824) | `git.mjs` | — | `correcao2-fluxo.test.mjs` |
| [E-61](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2839) | `medicao.mjs` | — | — |
| [E-62](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2858) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | — |
| [E-63](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2869) | — | — | — |
| [E-64](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2881) | `comandos.mjs` | `comandos.mjs` | — |
| [E-65](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2892) | `esqueleto.mjs`, `evidencias.mjs` | — | — |
| [E-66](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2904) | `evidencias.mjs` | — | — |
| [E-67](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2916) | `comandos.mjs` | `comandos.mjs` | — |
| [E-68](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2929) | — | — | — |
| [E-69](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2937) | `comandos.mjs` | `comandos.mjs` | — |
| [E-70](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2946) | — | — | — |
| [E-71](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2955) | `comandos.mjs`, `laco.mjs` | `comandos.mjs`, `laco.mjs` | — |
| [E-72](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2966) | `vermelho.mjs` | — | — |
| [E-73](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L2990) | `git.mjs` | — | — |
| [E-74](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3000) | — | — | — |
| [E-50](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3021) | `harness.mjs` | — | `correcao2-isolamento.test.mjs`, `lab-1810.test.mjs` |
| [E-51](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3042) | — | — | `correcao2-isolamento.test.mjs` |
| [E-52](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3061) | — | — | `correcao2-isolamento.test.mjs` |
| [E-53](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3077) | — | — | `correcao2-isolamento.test.mjs` |
| [E-54](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3088) | `comandos.mjs`, `despacho.mjs` | `comandos.mjs` | `correcao2-isolamento.test.mjs` |
| [E-55](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3100) | — | — | `correcao2-isolamento.test.mjs` |
| [E-56](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3114) | `zambot.mjs` | — | `correcao2-isolamento.test.mjs`, `filho-e-medicao.test.mjs` |
| [E-57](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3130) | `laco.mjs`, `modo.mjs` | `laco.mjs` | `correcao2-isolamento.test.mjs`, `filho-e-medicao.test.mjs` |
| [E-58](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3146) | — | — | `correcao2-isolamento.test.mjs` |
| [E-59](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3160) | `valvulas.mjs` | `valvulas.mjs` | `correcao2-isolamento.test.mjs` |
| [E-49](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3180) | `comandos.mjs`, `derivados.mjs` | `comandos.mjs` | `arena-correcao1.test.mjs` |
| [E-48](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3205) | `sabotagem.mjs` | — | `arena-correcao1.test.mjs` |
| [E-47](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3215) | `evidencias.mjs` | — | `arena-correcao1.test.mjs`, `correcao2-fluxo.test.mjs` |
| [E-46](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3227) | `laco.mjs` | `laco.mjs` | `arena-correcao1.test.mjs`, `correcao2-fluxo.test.mjs` |
| [E-45](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3238) | — | — | `arena-correcao1.test.mjs` |
| [E-44](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3253) | `esqueleto.mjs`, `perfil.mjs` | — | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs`, `correcao2-fluxo.test.mjs` |
| [E-43](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3270) | — | — | `arena-correcao1.test.mjs` |
| [E-42](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3281) | — | — | `arena-correcao1.test.mjs` |
| [E-41](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3290) | `comandos.mjs` | `comandos.mjs` | `arena-correcao1.test.mjs` |
| [E-40](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3305) | — | — | `arena-correcao1.test.mjs` |
| [E-39](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3320) | `comandos.mjs` | `comandos.mjs` | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs` |
| [E-37](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3348) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | `filho-e-medicao.test.mjs` |
| [E-36](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3357) | `veredito.mjs`, `zambot.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-35](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3375) | `modo.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-34](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3392) | `medicao.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-33](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3407) | `medicao.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-32](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3422) | `medicao.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-31](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3439) | — | — | `filho-e-medicao.test.mjs` |
| [E-30](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3456) | — | — | `filho-e-medicao.test.mjs` |
| [E-29](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3470) | — | — | `filho-e-medicao.test.mjs` |
| [E-28](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3483) | `harness.mjs` | — | `filho-e-medicao.test.mjs` |
| [E-27](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3493) | — | — | `filho-e-medicao.test.mjs` |
| [E-26](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3521) | `evidencias.mjs` | — | `arena-sem-commit.test.mjs` |
| [E-25](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3541) | — | — | `arena-sem-commit.test.mjs` |
| [E-24](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3556) | `comandos.mjs` | `comandos.mjs` | `arena-sem-commit.test.mjs` |
| [E-23](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3569) | `comandos.mjs`, `esqueleto.mjs`, `perfil.mjs` | `comandos.mjs` | `arena-sem-commit.test.mjs` |
| [E-22](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3595) | `cadeia.mjs`, `comandos.mjs` | `comandos.mjs` | `arena-sem-commit.test.mjs` |
| [E-21](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3614) | `laco.mjs` | `laco.mjs` | `arena-sem-commit.test.mjs` |
| [E-20](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3630) | — | — | `arena-sem-commit.test.mjs` |
| [E-19](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3648) | `comandos.mjs`, `evidencias.mjs` | `comandos.mjs` | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs` |
| [E-18](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3668) | `evidencias.mjs` | — | `arena-sem-commit.test.mjs` |
| [E-17](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3682) | `workflow-despacho.mjs` | `workflow-despacho.mjs` | `despacho-workflow.test.mjs` |
| [E-16](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3699) | — | — | `erros-pendentes.test.mjs` |
| [E-15](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3728) | `comandos.mjs`, `evidencias.mjs` | `comandos.mjs` | `erros-pendentes.test.mjs` |
| [E-14](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3743) | `pre-checagem.mjs` | — | `erros-pendentes.test.mjs` |
| [E-13](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3760) | `comandos.mjs` | `comandos.mjs` | `erros-pendentes.test.mjs` |
| [E-12](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3772) | `comandos-cadeia.mjs` | `comandos-cadeia.mjs` | `erros-pendentes.test.mjs` |
| [E-11](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3780) | `comandos.mjs` | `comandos.mjs` | `erros-pendentes.test.mjs` |
| [E-10](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3791) | `comandos.mjs`, `veredito.mjs` | `comandos.mjs` | `erros-pendentes.test.mjs` |
| [E-9](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3801) | `evidencias.mjs` | — | `erros-pendentes.test.mjs` |
| [E-8](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3813) | — | — | `erros-pendentes.test.mjs` |
| [E-7](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3821) | `revisao-humana.mjs` | — | — |
| [E-6](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3830) | `git.mjs` | — | — |
| [E-5](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3838) | `revisao-humana.mjs` | — | — |
| [E-4](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3846) | `workflow-despacho.mjs` | `workflow-despacho.mjs` | — |
| [E-3](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3855) | `workflow-despacho.mjs` | `workflow-despacho.mjs` | — |
| [E-2](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3860) | `harness.mjs` | — | — |
| [E-1](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L3867) | `argv.mjs` | — | `correcao-20261102-g2.test.mjs` |

Total: 288 entradas; com módulo citado: 196; com módulo citado ausente: 101; com teste que menciona ID: 252.
