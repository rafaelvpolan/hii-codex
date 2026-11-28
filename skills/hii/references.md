# Checklist de entrega

- Cubra cada requisito do pedido, incluindo cancelamento e falhas quando aplicáveis; não amplie o escopo.
- Confira contrato e semântica dos consumidores, limites, ordenação e isolamento entre tenants.
- Para estado compartilhado: duas execuções simultâneas, trava ocupada, mudança durante processamento, falha intermediária, esgotamento e repetição.
- Testes devem falhar diante da regressão e cobrir o comportamento, não apenas a implementação.
- Rode verificação real no estado final; indique comandos, falhas, custo e duração somente quando medidos.
