# Critérios históricos de revisão por lente

Critérios adaptados dos registros de melhorias do motor de origem. Aplique somente ao que for pertinente ao diff e ao contrato do repositório. Uma lacuna ou sugestão não comprova, por si só, um defeito de comportamento; achados precisam de cenário e evidência.

<!-- lente:qualidade -->
- **Borda de entrada:** parâmetro de quem chama (`NaN`, tipo, data inválida, faixa, maior que a
  janela) falha com erro claro, nunca devolve `NaN`/`undefined` em silêncio. Dado que a FONTE produz
  de verdade (estorno negativo, linha repetida, data adiante, buraco) não derruba a resposta.
- **Só o que o PR propõe:** requisito, limite ou campo que ninguém pediu é achado; número de regra que
  o pedido fixou e o PR mudou "porque os dados sugerem" também.
- **Contrato do consumidor:** nomes, unidades e formato batem com o tipo de quem consome; o período
  que a função manda ler cobre **tudo** o que ela calcula (janela, histórico, sequência); a semântica
  das bordas segue o mock/fixture do consumidor (`null` × zero, período corrente em aberto).
- **Concorrência** (quando o diff toca trava, fila, cron, marca d'água, cache ou contador), para cada
  estado compartilhado: duas execuções ao mesmo tempo; trava ocupada que gasta tentativa ou perde a
  mudança; evento que chega durante o processamento e some; marca que avança antes do fim (sem CAS);
  tentativas esgotadas sem recontagem; janela/lookback sem teto depois de uma parada longa; retentativa
  longa segurando o worker.
<!-- /lente:qualidade -->

<!-- lente:testes -->
- **Teste que falharia sem o código:** asserção tautológica, mock que torna o teste verdadeiro sempre,
  "uma consulta" que conta chamadas em vez de statements — achado.
- **Um teste por requisito** e pelas bordas que o PR toca (mínimo exato e mínimo − 1, entrada
  inválida, troca de config mudando o resultado, duas empresas para o tenant, o maior caso para o
  período a ler).
- **Diff de teste enxuto:** spec monolítico de centenas de linhas, teste duplicado, nome de teste
  fora do idioma do repo.
- **Requisito sem prova (E-288):** cada linha da tabela de requisitos do plano (requisito -> teste
  ou critério) tem prova que passa; recurso assíncrono (job, export, stream) sem teste de
  **cancelar**, de **abandono pelo cliente**, de expirar/limpar, de falha e de repetição
  idempotente; lista paginada sem vazio, limite e ordem; endpoint sem dois tenants e erro->status.
<!-- /lente:testes -->

<!-- lente:dados -->
- **Consulta de lista:** sem `LIMIT`, sem `ORDER BY` determinístico ou sem o limite de tempo que o
  repositório já usa; corte silencioso ao estourar o teto; uma consulta por item onde cabia uma
  em lote (N+1).
- **Cache:** chave sem a empresa; dado lido do cache usado sem validar, como se fosse confiável.
- **Calibração ou relatório de dados** (quando o PR traz): consulta que não é só leitura; período que
  passa do fim dos dados reais; amostra de massa de teste ou de poucas unidades decidindo a regra;
  extrapolação (um mês vezes três); consulta que conta diferente da regra; distribuição não medida.
- **Oráculo real (E-285):** regra de conversão ou arredondamento citada como oráculo que NÃO foi
  executada no oráculo real (`Intl`, PHP CLI, o próprio MySQL) antes de virar código — porte conta
  como não conferido; paridade declarada sem dois oráculos independentes ou teste diferencial;
  comparador que importa ou porta o mesmo modelo do código sob teste (prova circular, achado de
  correção); veredito de paridade que não declara os regimes que a base não exercita.
<!-- /lente:dados -->

<!-- lente:seguranca -->
- **Tenant:** toda consulta e toda chave de cache filtram pela empresa do token; falta o teste com duas
  empresas provando que uma não vê a outra.
- **Erro e status:** erro de domínio herdando erro de outro contexto que muda o status HTTP (um 500
  que vira 422, um 422 que vaza detalhe interno).
<!-- /lente:seguranca -->

<!-- lente:arquitetura -->
- **Camadas:** regra de negócio no use case ou no controller em vez do domínio; janela/política
  montada fora do lugar que a regra mora.
- **Porta alargada:** interface ou repositório existente ganhou método que obriga a mexer em specs
  alheios — porta nova era o corte.
- **Molde do repositório:** cron, fila, worker e agendamento que desviam do padrão que o repo já usa,
  sem motivo escrito no PR.
- **Fonte única:** número de regra, texto mostrado ao usuário ou unidade fixo no código fora da config
  que o PR criou; arquivo, helper ou extra de escala que o pedido não pede.
<!-- /lente:arquitetura -->

<!-- lente:manutenibilidade -->
- **Diff enxuto:** arquivos e linhas além do que o PR precisa; validação repetida; comentário de prosa
  no código onde a regra do repo proíbe.
<!-- /lente:manutenibilidade -->
