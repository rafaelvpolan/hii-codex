# Auditoria da segunda opinião de risco

Origem: `hii/lib/decisao.mjs` no commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. A origem contém implementação de segunda opinião pelo serviço JEV; o plano histórico de juízo mais amplo era uma proposta, não prova de que todas as suas fases existiam. O destino usa Codex, sem Nexus.

| Interface ou comportamento da origem | Correspondência no Codex | Situação |
| --- | --- | --- |
| `URL_DO_JEV` | Nenhuma URL externa equivalente em `decisao.mjs`. | Interface específica do serviço anterior, não transportada. |
| `perguntarAoJev` | `perguntarAoCodex` despacha leitura com schema booleano e valida os seis campos. | Substituição funcional parcial, não compatível em assinatura nem em formato de resposta. `test/decisao-core.test.mjs` usa despacho simulado; falta avaliação real e integração. |
| `limiarDaDecisao` | Não há probabilidade nem limiar no schema booleano Codex. | Não é equivalente: não afirmar calibração ou confiança numérica. Se o ciclo exigir limiar calibrado, será necessário definir contrato e medir antes de usar. |
| `modoDaDecisao` | Mantém modos desligado, sombra e aplicar; valor inválido gera erro. | Comportamento mais estrito que a origem, que cai para desligado. Conferir propagação do erro no ciclo. |
| `estadoDaMicrotask` | Inclui objetivo, título, instrução e arquivos limitados. | Metadados da tarefa ainda podem conter informação sensível; validar escopo e autorização de envio no fluxo. |
| `segundaOpiniaoDaLente` | No modo aplicar, risco ou falha pede revisão preventiva; sombra registra sem alterar decisão. | `test/decisao-core.test.mjs` cobre decisão isolada. Falta confirmar que nunca remove lente exigida, que o registro e os custos são preservados e que o gate integrado age de acordo. |
| `registrarDecisao` | Há registro local de decisões; destino também expõe registro de medição. | Validar concorrência, integridade, redação de dados e recuperação na execução integrada. |

Não foi medido se essa segunda opinião reduz custo ou latência, nem se melhora qualidade frente à execução pura. A decisão não substitui evidência de testes ou gate.
