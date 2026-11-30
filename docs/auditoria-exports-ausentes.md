# Classificação dos exports ausentes

A [comparação sintática](auditoria-exports.md) identifica 239 nomes exportados na origem que não aparecem com o mesmo nome no módulo correspondente. São 185 em seis módulos ausentes e 54 em quatro módulos presentes. Um nome ausente pode ter substituição em outro arquivo; um nome igual não garante o mesmo contrato. A classificação funcional não foi concluída para cada símbolo individual.

| Grupo | Quantidade | Interpretação e pendência |
| --- | ---: | --- |
| `comandos.mjs` e `comandos-cadeia.mjs` | 137 | O módulo original não está publicado; abertura, despacho, evidência, fecho por cobertura e gate têm adaptações parciais na CLI Codex. Elas não substituem a orquestração completa nem o certificado; consultar [mapa por interface](auditoria-comandos-interfaces.md) e [auditoria do ciclo](auditoria-ciclo.md). |
| `laco.mjs` | 12 | Executor ausente; `politica-laco.mjs` oferece quatro políticas isoladas, com diferenças de validação. Foto de progresso, persistência, orçamento e execução ainda não foram integrados; ver [classificação individual](auditoria-laco-aval-interfaces.md). |
| `aval-humano.mjs` | 21 | Leitor e comprovação da origem dependem do transcript anterior. Autoria, vínculo e frescor de autorização Codex precisam de implementação e prova própria; ver [classificação individual](auditoria-laco-aval-interfaces.md). |
| `workflow-despacho.mjs` e `workflow-zambot.mjs` | 15 | Transporte da origem não está presente. A [classificação individual](auditoria-workflow-interfaces.md) identifica correspondências parciais e garantias que ainda exigem validação, sem Nexus. |
| `decisao.mjs` | 3 | As três interfaces específicas e sua substituição parcial estão detalhadas em [auditoria de decisão](auditoria-decisao.md); validar falhas e integração. |
| `harness.mjs` | 23 | Classificação dos 23 nomes em [auditoria do harness](auditoria-harness.md); autorização, progresso e isolamento ainda exigem prova integrada. |
| `medicao-total.mjs` e `medicao.mjs` | 28 | Interfaces antigas de descoberta, agregação e apresentação não estão presentes com esses nomes. O equivalente de API e a estimativa são parciais; ver [classificação individual](auditoria-medicao-interfaces.md) e [auditoria da medição](auditoria-medicao.md). |

Os totais são derivados do inventário atual e precisam ser reavaliados quando módulos forem alterados. A verificação reprodutível detecta mudança nos dados da comparação; ela não atualiza automaticamente esta interpretação funcional.
