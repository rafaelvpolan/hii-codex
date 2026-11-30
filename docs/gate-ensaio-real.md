# Ensaio real do gate isolado

Em 30/11/2026, executamos `node bin/hii.mjs gate` com Codex CLI `0.164.0`, autenticado por conta ChatGPT, em repositório Git temporário criado apenas para este ensaio. A base tinha `dobro = n => n * 2`; a árvore revisada alterava a função para `n * 3`. O objetivo informado pedia preservar o dobro. Nenhum arquivo do projeto foi incluído no diff da experiência.

O gate retornou `BLOCKED`, classe `c-regressao-base`, com exemplo de `dobro(2)` retornando 6 em vez de 4. O comando saiu com código 1 e decisão `corrigir`. A CLI reportou 18.238 tokens de entrada, nenhum token de entrada em cache e 126 de saída; o modelo efetivamente usado e o custo faturado não foram informados. O equivalente da API ficou `null`, portanto não há valor em dólares demonstrável. Não foi medida duração confiável da execução nem qualidade em uma amostra estatística.

O registro JSON e o transcript foram gravados em diretórios temporários da máquina que executou a experiência; sua permanência não é garantida e eles não foram publicados. O teste automatizado `test/gate-cli.test.mjs` exercita o mesmo caminho com Git real e processo Codex simulado, mas não substitui este ensaio real.

Este caso demonstra apenas que uma revisão isolada detectou uma regressão simples em uma execução. Não prova isolamento completo de ferramentas, equivalência do ciclo com o hii-claude, qualidade geral, custo total da sessão, nem superioridade frente ao Codex puro. A integração do estado, evidências e certificado e a arena continuam pendentes.

Uma segunda tentativa com o modelo explicitamente solicitado `gpt-6.2-sol` foi recusada pela CLI antes de produzir veredito: a mensagem informou que esse modelo não era compatível com a conta ChatGPT usada. Não há tokens ou custo dessa tentativa a relatar. A falha expôs HC-150, sobre o caminho do log de diagnóstico. Disponibilidade de modelos varia conforme a conta e não pode ser inferida da tabela de preços.
