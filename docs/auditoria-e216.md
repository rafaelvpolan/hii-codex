# E-216: seis causas de custo e duração

A [entrada E-216 da origem](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/hii/ERROS.md#L510) registra seis correções distintas. Os testes citados abaixo mostram componentes específicos; não demonstram economia real nem o funcionamento integrado do motor Codex.

| Item da origem | Evidência no Codex | Lacuna |
| --- | --- | --- |
| 1. Desenhar busca todos os achados em uma passada e evita repetição sem progresso. | `motor-core/lib/desenhar.mjs`; `test/historico-desenho.test.mjs` verifica estrutura de achados e orientação de varredura. Um caso original de reconhecimento de repetição e novidade passou no seletor literal. | Execução do projetista, detecção de repetição e limite de passadas no fluxo completo precisam ser validados. |
| 2. Revisão do plano preserva microtasks cujo trabalho e critérios continuam válidos. | `motor-core/lib/preservacao.mjs`; `test/preservacao-historico.test.mjs` cobre cenários de preservação, valores e tentativa posterior. O caso original E-239 passou no seletor; o caso E-216 que ignora mudança de título diverge deliberadamente por HC-107, pois o título é enviado ao especialista. | A revisão de plano precisa aplicar a decisão, revalidar fingerprint e persistir o estado sem perder trabalho. |
| 3. Decisões do dono viram restrições para quem escreve e revisa. | `motor-core/lib/decisoes-do-dono.mjs`; `test/decisoes-historico.test.mjs` cobre formato, fonte e data. | Falta comprovar autoria Codex e propagação das decisões para todos os despachos, reparos e lentes. |
| 4. Mover e apagar arquivos dentro do write set por operação do motor. | `motor-core/lib/operacoes-de-arquivo.mjs`; `test/operacoes-core.test.mjs` cobre limites, conflitos e reversão em falha. | Falta integrar o pedido do agente, controle de autorização e recuperação de interrupção ao ciclo. |
| 5. Freio conta voltas sem progresso e mantém teto absoluto. | `motor-core/lib/politica-laco.mjs`; `test/politica-laco.test.mjs` e dois casos originais no seletor. | A foto de progresso a partir do estado e das evidências e o executor do laço não estão integrados; limite monetário não é comprovado por custo equivalente. |
| 6. Microtasks cumpridas podem cobrir fases da cadeia no fecho. | Regras de fases existem em `motor-core/lib/cadeia.mjs`; `test/cadeia-core.test.mjs` verifica seleção e validação. | A decisão de cobertura por microtasks e sua aplicação em `passo` e `fechar` dependem dos comandos ausentes; os testes citados não a comprovam. |

A origem também registra que o limiar de associação de achados e a economia de tempo e dinheiro não foram cobertos por rodada real naquele relato. Uma comparação Codex versus puro, com isolamento e medições válidas, continua necessária.
