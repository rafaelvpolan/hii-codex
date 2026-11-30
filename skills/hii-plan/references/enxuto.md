# Planejamento enxuto para tarefas complexas

Mantenha estudo, desenho, implementação e correção no contexto da sessão condutora. A revisão independente é útil quando delegação estiver autorizada; caso contrário, revise na própria sessão e declare essa limitação. Estas orientações não substituem um ciclo de evidência e certificado do motor.

## Estudar e planejar

1. Leia o pedido literal, instruções do repositório, código afetado, consumidores, tipos e testes pertinentes. Relacione cada obrigação e cada situação narrada a comportamento e verificação. Uma situação descrita no problema faz parte do escopo, mesmo que não apareça numa lista de requisitos.
2. Examine comportamentos necessários para que a entrega funcione: por exemplo, para trabalho assíncrono, criação, consulta, cancelamento, abandono, expiração, falha, repetição e liberação de capacidade. Para cada um, identifique teste ou motivo de não aplicação, sem inventar funcionalidades desvinculadas do pedido.
3. Identifique contrato publicado, seus consumidores e limites; preserve significado de campos, valores, status e erros existentes. Prefira extensão compatível quando disponível; não envie para aprovação uma opção que rompa contrato existente sem que o pedido a autorize. Introduza estado compartilhado, filas ou infraestrutura adicionais somente quando necessários para cumprir o pedido.
4. Identifique estados compartilhados, falhas, bordas e garantias que não podem regredir. Faça um plano proporcional com arquivos, ordem, decisões e verificações. Resolva escolhas rotineiras pela evidência e autorização da sessão; peça esclarecimento para uma decisão de negócio que não possa ser inferida.

## Implementar, revisar e verificar

- Implemente o menor conjunto de mudanças que cubra o pedido e preserve as garantias. Escolha testes que comprovem riscos e comportamento; siga as instruções do repositório sobre testes e validação.
- Revise correção, concorrência e contrato do consumidor; cobertura das situações narradas; e testes e simplicidade. Se a mudança afetar uma rota, resposta ou operação protegida, inclua autorização e contrato público; confirme que a negação não altera o recurso nem retorna sucesso e que a idempotência não contorna a permissão. Considere o diff e arquivos novos relevantes.
- Revisores independentes, quando explicitamente autorizados e disponíveis, recebem pedido, alterações e contexto necessários e devolvem achados com arquivo, linha, cenário e impacto. Caso contrário, a sessão faz revisão própria e não a chama de independente.
- A sessão que mantém o desenho aplica correções e roda verificações adequadas na árvore final. Informe resultados, limitações e decisões relevantes; publicação e outros efeitos externos seguem as instruções e autorizações recebidas.

## Concorrência e persistência

Para cada estado compartilhado pertinente, examine e teste conforme o risco:

- duas execuções simultâneas e atomicidade da exclusão;
- trava ocupada, espera limitada e preservação do trabalho pendente;
- evento ou alteração que chega durante o processamento;
- falha intermediária, avanço de progresso, repetição e idempotência;
- esgotamento de tentativas e forma de recuperação ou alerta;
- janelas, lotes, ordenação e tempo de consulta limitados;
- leitura em lote e ausência de N+1 quando relevantes;
- compatibilidade com o padrão existente de fila, worker, cron e armazenamento.

Se algum item não se aplicar, registre o motivo quando necessário para compreender a decisão. Não alegue prova para verificação não executada.
