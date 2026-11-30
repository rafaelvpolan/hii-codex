# Interfaces importadas pela origem

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Gerado por `python3 tools/auditar-interfaces.py --origem <checkout> --saida docs/interfaces-origem.md`.

Análise textual de imports nomeados literais `./*.mjs` na origem e declarações de export no núcleo público. Ela não cobre imports dinâmicos, reexports por `*`, semântica, assinaturas, comportamento ou compatibilidade indireta. Um símbolo presente pode ter contrato diferente. A coluna indica ausência observada, não prova que o fluxo possa ser integrado.

| Módulo de origem | Módulos importados ausentes | Símbolos importados não encontrados |
| --- | --- | --- |
| `achados.mjs` | — | — |
| `aprendizados.mjs` | — | — |
| `argv.mjs` | — | — |
| `aval-humano.mjs` | — | `medicao.mjs: slugDoProjeto` |
| `base.mjs` | — | — |
| `cadeia.mjs` | — | — |
| `chave-humana.mjs` | — | — |
| `comandos-cadeia.mjs` | `comandos.mjs`, `workflow-despacho.mjs` | `medicao-total.mjs: estimarRodada`, `medicao-total.mjs: historicoDeExecucoes`, `medicao-total.mjs: linhasDaEstimativa`, `medicao-total.mjs: linhasDaMedicaoTotal`, `medicao-total.mjs: linhasDoCard`, `medicao-total.mjs: medirCard`, `medicao-total.mjs: medirExecucao` |
| `comandos.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` | — |
| `conjunto.mjs` | — | — |
| `contrato-do-repo.mjs` | — | — |
| `contrato.mjs` | — | — |
| `contratos.mjs` | — | — |
| `custo-por-papel.mjs` | — | — |
| `decisao.mjs` | — | — |
| `decisoes-do-dono.mjs` | — | — |
| `derivados.mjs` | — | — |
| `desenhar.mjs` | — | — |
| `despacho.mjs` | — | — |
| `dispensa-de-fase.mjs` | — | — |
| `escopo-da-entrega.mjs` | — | — |
| `esqueleto.mjs` | — | — |
| `estado.mjs` | — | — |
| `evidencias.mjs` | — | — |
| `faltando.mjs` | — | — |
| `git.mjs` | — | — |
| `grafo-do-diff.mjs` | — | — |
| `harness.mjs` | — | `medicao.mjs: compactarNegacao`, `medicao.mjs: compactarUso`, `medicao.mjs: compactarUsoPorModelo` |
| `incremental.mjs` | — | — |
| `independencia.mjs` | — | — |
| `isolamento.mjs` | — | — |
| `laco.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` | — |
| `lente-microtask.mjs` | — | — |
| `lotes.mjs` | — | — |
| `medicao-total.mjs` | — | `medicao.mjs: doCheckout`, `medicao.mjs: lerJsonl`, `medicao.mjs: mensagensUnicas`, `medicao.mjs: pastasDaOrquestradora` |
| `medicao.mjs` | — | — |
| `modo-de-trabalho.mjs` | — | — |
| `modo-execucao.mjs` | — | — |
| `modo.mjs` | — | — |
| `operacoes-de-arquivo.mjs` | — | — |
| `perfil.mjs` | — | — |
| `pre-checagem.mjs` | — | — |
| `preservacao.mjs` | — | — |
| `progresso.mjs` | — | — |
| `refino.mjs` | — | — |
| `requisitos.mjs` | — | — |
| `review-pr.mjs` | — | — |
| `revisao-humana.mjs` | — | — |
| `revisao.mjs` | — | — |
| `risco.mjs` | — | — |
| `sabotagem.mjs` | — | — |
| `saida-curta.mjs` | — | — |
| `texto.mjs` | — | — |
| `valvulas.mjs` | — | — |
| `veredito.mjs` | — | — |
| `vermelho.mjs` | — | — |
| `vizinhanca.mjs` | — | — |
| `workflow-despacho.mjs` | — | — |
| `workflow-zambot.mjs` | — | — |
| `zambot.mjs` | — | — |

Total: 60 módulos; módulos com imports ausentes: 3; módulos com símbolos não encontrados: 4.

## Interpretação das principais lacunas

- A análise aponta módulos de comando e de laço que dependem de arquivos ainda ausentes: isso impede testar esses fluxos no núcleo público sem adaptação.
- Os símbolos antigos de medição apontados no harness e no aval pertencem à interface da origem. O harness público foi reescrito para Codex, e o aval antigo não deve ser copiado como solução para Codex; não se deve restaurar essas funções apenas para satisfazer imports.
- O módulo de medição total ainda depende de funções não disponíveis e precisa ser adaptado ao formato de sessão Codex, mantendo cobrança desconhecida quando não houver prova.
