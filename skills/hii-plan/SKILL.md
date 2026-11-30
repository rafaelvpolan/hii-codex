---
name: hii-plan
description: Planeja e executa tarefas complexas de código preservando o contexto de desenho e verificando riscos.
---

Leia a skill hii, seu checklist e [planejamento enxuto](references/enxuto.md). Mantenha estudo, plano e implementação na mesma sessão para preservar as decisões de desenho.

1. Leia o pedido literal, o código afetado e seus consumidores. Relacione cada obrigação e situação descrita ao tratamento e à verificação. Para comportamentos implícitos necessários, registre teste ou motivo de não aplicação. Identifique contratos publicados, estados compartilhados, cenários de falha e o menor conjunto de arquivos que cumpre o pedido.
2. Faça um plano proporcional com ordem, arquivos, decisões e verificações. Preserve contratos existentes e escolha soluções compatíveis quando disponíveis. Solicite esclarecimento apenas para decisões que não possam ser resolvidas com o contexto e a autorização recebidos.
3. Implemente e verifique. Para concorrência, analise exclusão, eventos durante a execução, falhas, idempotência, esgotamento e limites; aplique o checklist de entrega a cada risco pertinente.
4. Revise correção e concorrência, cobertura do pedido, testes e simplicidade; se houver rota ou contrato público, examine também autorização e compatibilidade. Uma revisão independente depende de delegação permitida; caso contrário, identifique-a como revisão da própria sessão. A revisão deve considerar o diff e os arquivos novos e apontar cenários concretos.
5. Corrija achados verificáveis e execute as verificações adequadas na árvore final. Relate resultados, falhas e decisões relevantes. Publicação e efeitos externos seguem as instruções e a autorização da sessão.
