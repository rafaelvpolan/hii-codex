# Medição de uso e equivalente pela API

O adaptador registra os tokens que a CLI Codex retorna: entrada, entrada em cache, escrita em cache e saída. O modelo deve ser informado explicitamente por `HII_CODEX_MODEL` ou pela requisição; se não for, a identidade não é inferida. O valor retornado em `custoUsd` permanece desconhecido quando não há informação de faturamento.

Para `gpt-6.1-sol` e `gpt-6.2-sol`, a biblioteca calcula também `custoEquivalenteApi`: usa aritmética inteira para aplicar a tarifa pública da API padrão por milhão, observada em 28/11/2026: US$ 2 de entrada, US$ 0,10 de entrada em cache e US$ 10 de saída. Fontes: [GPT-6.1 Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol) e [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol). O cálculo cobra entrada não armazenada e entrada em cache uma vez cada.

O resultado é um equivalente matemático pela tabela aplicado aos tokens informados, **não o valor efetivamente cobrado**. A conta usada aqui autentica pelo ChatGPT: uso incluído na assinatura e créditos seguem a [política de créditos](https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans). Outras modalidades, tiers, custos de ferramentas e arredondamentos podem diferir. A tabela precisa ser revalidada quando os preços mudarem.

A API aplica faixa diferente acima de 272 mil tokens de entrada por requisição. Como a CLI pode devolver uso agregado de várias requisições, quando o total excede esse limite a função recusa estimar: não sabe quais requisições cruzaram a faixa. Também recusa quando há escrita em cache sem retenção conhecida, dados incompletos ou modelo sem tabela. Não multiplica tokens de raciocínio separadamente quando eles já fazem parte da saída.

Um valor calculado após o encerramento não é um teto rígido durante o despacho. Enquanto não houver mecanismo verificável para limitar o custo em dólares em execução, o adaptador recusa pedido que declare esse teto.

A soma de equivalentes usa aritmética decimal e só retorna total quando todas as parcelas e a tabela são conhecidas e compatíveis. Ela não inclui automaticamente chamadas que ainda não foram integradas ao registro da execução; por isso não comprova o custo total da arena.

`medirRegistrosCodex` lê eventos `token_usage_record` de um JSONL de sessão fornecido pelo chamador, relaciona cada resposta ao modelo do contexto anterior e deduplica pelo identificador da resposta. Ausência de contexto, conflito, tarifa desconhecida ou uso incompleto impede o total. Essa função não seleciona nem autentica a sessão e ainda não está integrada ao ciclo ou à arena; não se deve confundir seu resultado com o custo total de uma execução distribuída.

`resumirEquivalenteDeAgentes` calcula o equivalente dos despachos registrados a partir dos tokens e modelos solicitados, com aritmética decimal. O resultado é desconhecido se faltar sessão, modelo, uso ou tarifa, ou se uma sessão se repetir. O total não inclui a sessão condutora; a ligação ao comando de relatório está apenas na cópia local do ciclo e ainda requer validação de ponta a ponta.

`avaliarLimiteEquivalente` oferece uma decisão para um freio **entre despachos**, baseado somente no equivalente conhecido dos agentes registrados. Não impede que uma chamada em andamento ultrapasse o valor, não inclui a sessão condutora e não limita a cobrança real. A função ainda não está ligada ao laço; ela não substitui um teto rígido.
