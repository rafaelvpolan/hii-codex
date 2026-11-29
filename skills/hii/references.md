# Checklist de entrega

- Cubra cada requisito do pedido, incluindo cancelamento e falhas quando aplicáveis; não amplie o escopo.
- Confira contrato e semântica dos consumidores, limites, ordenação e isolamento entre tenants.
- Para estado compartilhado: duas execuções simultâneas, trava ocupada, mudança durante processamento, falha intermediária, esgotamento e repetição.
- Testes devem falhar diante da regressão e cobrir o comportamento, não apenas a implementação.
- Rode verificação real no estado final; indique comandos, falhas, custo e duração somente quando medidos.
- Para cada situação descrita no pedido, identifique o comportamento esperado e como será verificado; inclua requisitos implícitos necessários para a entrega, como cancelamento e abandono quando aplicáveis.
- Preserve contratos públicos existentes, a menos que a mudança seja solicitada; quando uma alteração for necessária, identifique consumidores e compatibilidade. Não apresente uma ação não executada como resposta de sucesso.
- Em rotas e operações com dados, confira autorização, condição de erro e isolamento por usuário ou organização; evite dados sensíveis em logs, chaves de cache e identificadores de trabalho.
- Quando a mudança afetar rota ou contrato público, inclua esses pontos na revisão e registre se ela teve independência ou foi feita pela própria sessão.
