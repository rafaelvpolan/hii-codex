# Classificação dos exports ausentes

A [comparação sintática](auditoria-exports.md) identifica 239 nomes exportados na origem que não aparecem com o mesmo nome no módulo correspondente. São 185 em seis módulos ausentes e 54 em quatro módulos presentes. Um nome ausente pode ter substituição em outro arquivo; um nome igual não garante o mesmo contrato. A classificação funcional não foi concluída para cada símbolo individual.

| Grupo | Quantidade | Interpretação e pendência |
| --- | ---: | --- |
| `comandos.mjs` e `comandos-cadeia.mjs` | 137 | Orquestração de estado, fases, despacho, gate, evidência e fecho não está publicada. Componentes isolados não substituem os comandos; consultar [auditoria do ciclo](auditoria-ciclo.md). |
| `laco.mjs` | 12 | Executor ausente; `politica-laco.mjs` oferece quatro políticas isoladas, com diferenças de validação. Foto de progresso, persistência, orçamento e execução ainda não foram integrados. |
| `aval-humano.mjs` | 21 | Leitor e comprovação da origem dependem do transcript anterior. Autoria, vínculo e frescor de autorização Codex precisam de implementação e prova própria. |
| `workflow-despacho.mjs` e `workflow-zambot.mjs` | 15 | Transporte da origem não está presente. As garantias de vínculo entre pedido, resultado, arquivos e fingerprint devem ser preservadas no adaptador Codex, sem Nexus. |
| `decisao.mjs` | 3 | Interfaces específicas do serviço JEV não foram portadas; o destino usa segunda opinião estruturada Codex. Validar comportamento e tratamento de falhas no ciclo. |
| `harness.mjs` | 23 | Parte das interfaces é específica do provedor anterior; outras incluem autorização, progresso e isolamento. Conferir cada garantia no adaptador Codex e nos testes antes de considerá-la substituída. |
| `medicao-total.mjs` e `medicao.mjs` | 28 | Interfaces antigas de descoberta, agregação e apresentação não estão presentes com esses nomes. O equivalente de API e a estimativa são parciais; ver [auditoria da medição](auditoria-medicao.md). |

Os totais são derivados do inventário atual e precisam ser reavaliados quando módulos forem alterados. A verificação reprodutível detecta mudança nos dados da comparação; ela não atualiza automaticamente esta interpretação funcional.
