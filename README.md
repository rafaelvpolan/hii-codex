# hii-codex

Skills de desenvolvimento para Codex, baseadas nas lições práticas do HII e do hii-claude. Mantêm estudo, desenho e implementação na sessão principal; usam revisão proporcional e só afirmam evidência quando uma verificação realmente executou. Não dependem de Nexus.

## Estado

Protótipo inicial para avaliação. A CLI recomenda um modo, oferece base manual, executa microtasks isoladas e coleta evidências, com gate preliminar vinculado à execução. Ela registra cobertura de fases por microtasks e pode concluir a execução, mas **não** conclui o ciclo completo nem emite o certificado do hii-claude. Um [ensaio real simples](docs/gate-ensaio-real.md) verificou o gate isolado; não há medição que demonstre equivalência ou superioridade. Veja [histórico e limites](docs/historico.md).

## Usar

Requer Node.js 20+, Codex e utilitários GNU (`mv -T`) para o instalador. A captura de consumidores em outro checkout exige Linux com procfs e `O_NOFOLLOW`. Clone o repositório e execute `npm ci --ignore-scripts` na raiz. Execute `bash instalar.sh` para instalar as cinco skills no diretório de skills do Codex; o script recusa substituir skills existentes. Defina `HII_CODEX_HOME` com o caminho absoluto deste clone no ambiente em que o Codex inicia. Reinicie a sessão para carregar as skills. Invoque `$hii`, `$hii-plan`, `$hii-review`, `$hii-review-pr` ou `$hii-refinar`.

```sh
node bin/hii.mjs modo 'criar job com concorrência'
# Opcional, antes de abrir: definir uma chave em terminal interativo
node bin/hii.mjs chave definir
node bin/hii.mjs abrir 'objetivo' --sobre HEAD
node bin/hii.mjs rascunho --execucao '<id>' --arquivo plano.json
node bin/hii.mjs rascunho --mostrar '<id>'
# Se faltar tabela de contratos e houver projetista de leitura no plano:
node bin/hii.mjs desenhar-contratos --execucao '<id>'
# Revise o novo rascunho e use seu hash na assinatura.
# Opcional: assinar o hash retornado pelo rascunho em terminal interativo
node bin/hii.mjs plano --assinar '<id>' --hash '<sha256-do-rascunho>'
node bin/hii.mjs plano --verificar '<id>'
node bin/hii.mjs proxima --execucao '<id>'
node bin/hii.mjs despachar --execucao '<id>'
node bin/hii.mjs integrar --execucao '<id>'
node bin/hii.mjs revisar-microtask --execucao '<id>'
# Se a revisão reprovar, gerar e integrar um reparo antes de revisar novamente:
node bin/hii.mjs despachar --execucao '<id>' --reparo
node bin/hii.mjs integrar --execucao '<id>'
node bin/hii.mjs revisar-microtask --execucao '<id>'
node bin/hii.mjs feito --execucao '<id>'
# Após todas as microtasks e a reauditoria necessária:
node bin/hii.mjs evidencias --execucao '<id>'
# O fecho recusa supressões de verificações e alterações da régua sem aceite específico.
node bin/hii.mjs concluir-execucao --execucao '<id>'
node bin/hii.mjs concluir-execucao --verificar '<id>'
# Após interrupção durante o despacho ou a aplicação:
node bin/hii.mjs recuperar --execucao '<id>'
node bin/hii.mjs base
node bin/hii.mjs base nota 'chave' 'aprendizado'
node bin/hii.mjs gate --base '<sha-completo-da-base>' --objetivo 'descrever a mudança'
# Para uma execução com plano assinado e evidência aprovada e vigente:
node bin/hii.mjs gate --execucao '<id>'
node bin/hii.mjs gate --verificar '<id>'
# Após gate final aprovado, assine o aval em terminal interativo:
node bin/hii.mjs aval --assinar '<id>'
node bin/hii.mjs aval --verificar '<id>'
npm test
```

O desenho de contratos despacha o Codex em leitura e consome uso. Ele produz um novo rascunho para revisão e assinatura; não aprova a proposta. Para uma interrupção, `recuperar --desenho <id>` exige que os processos tenham terminado e pode deixar worktrees órfãos para inspeção. A medição apresenta o uso de desenho separadamente e sinaliza parcelas desconhecidas.

O modo é uma sugestão conservadora, não um gate de segurança. A autorização para subagentes depende do ambiente e das instruções da sessão. Não executa publicação nem envia mensagens por conta própria.

A base é mantida fora do repositório em `MOTOR_HOME` ou no diretório de estado padrão. `base --payload` e ingestão automática de achados dependem do ciclo ainda não integrado.

O comando `gate` revisa a árvore atual contra a base imutável informada, incluindo arquivos novos não ignorados, e executa o Codex em modo de leitura. Ele consome uso do Codex e grava logs e `resultado.json` em um diretório temporário indicado na saída; esses logs podem conter conteúdo da revisão. O relatório inclui tempo, sessão, modelo solicitado e equivalente de API dos despachos quando há tarifa e dados suficientes; esse equivalente não é cobrança e exclui a sessão condutora. O veredito é uma revisão isolada, não aval humano nem certificado; cobertura incompleta impede aprovação.

A modalidade `gate --execucao` registra a revisão em uma execução existente; após o fecho, uma revisão final aprovada promove a execução a `REVIEWED`. `--verificar` recusa vigência quando plano, objetivo, base ou árvore mudam. A abertura fixa commit ancestral, índice ou merge-base e grava estado fora do checkout; planejamento e execução completos ainda não estão disponíveis, e essa verificação não substitui aval, evidência nem certificado.

`rascunho` valida o contrato e registra pendências de tabelas e garantias para uma execução aberta. `--mostrar` apresenta o plano integral e reavalia as pendências antes de uma eventual assinatura. É somente um rascunho: não aprova o plano nem autoriza despacho; a existência das fontes de arquivo é conferida dentro do checkout, mas sua autoria e a integração do planejamento completo ainda faltam.

A assinatura opcional exige chave fixada na abertura, rascunho sem pendências e terminal interativo; comprova posse da chave, não identidade humana. Não autoriza o despacho automático nem substitui aval da árvore. Execuções abertas antes da definição da chave não a recebem retroativamente.

O rascunho novo exige uma tabela de requisitos para tipos detectados, como trabalho assíncrono, listagem paginada e endpoint; sem ela, não pode ser assinado. A detecção usa palavras e não substitui a análise dos requisitos.

Depois das microtasks, `node bin/hii.mjs evidencias --execucao <id>` executa os critérios em worktree temporário; `evidencias --verificar <id>` verifica se o relatório aprovado ainda corresponde ao plano e à árvore. Dependências não versionadas podem não existir no worktree e produzir resultado inconclusivo. Os comandos dos critérios são executados pelo ambiente local; o worktree não isola rede ou ferramentas. A coleta repete os comandos da prova vermelha na árvore final e confere requisitos por critério aprovado ou por título, e títulos das tabelas de corridas, garantias e contratos, em arquivos alcançados por comando de teste reconhecido. Isso não garante que a asserção prove o comportamento. Resultados de teste que informam casos ignorados ficam inconclusivos; testes apontados como garantias da base não podem perder conteúdo nem mudar de modo, exceto formatação JS/TS equivalente. Relatórios coletados antes da guarda HC-198 precisam ser gerados novamente. Ela ainda não encerra fases nem certifica a execução.

Com as microtasks concluídas e a evidência aprovada e vigente, `node bin/hii.mjs gate --execucao <id>` executa uma revisão preliminar vinculada ao relatório. Coletar nova evidência ou alterar a árvore invalida a revisão anterior. O pedido inclui alertas quando o vermelho veio de importação ou não tem classificação; isso pede revisão da capacidade do teste de provar o comportamento. Ela não conclui as fases nem substitui o gate final ou certificado.

`node bin/hii.mjs fases --execucao <id>` diagnostica as fases aplicáveis à árvore atual e mostra microtasks candidatas por especialista ou papel. Uma candidata, mesmo concluída, não prova o fechamento da fase. O diagnóstico respeita o modo somente execução do ambiente e informa quando ele está ativo.

`proxima` prepara e mostra o pedido da próxima microtask, com contrato e base, mas ainda não despacha o especialista nem altera o checkout.

`despachar` executa uma microtask em worktree temporário; quando for de leitura, rejeita alterações rastreáveis, registra o resultado redigido no checkpoint e o fornece como dado não confiável às tarefas dependentes. O resultado não é uma revisão nem aprovação da entrega. Para uma microtask escritora, executa o especialista em worktree temporário e salva uma proposta de patch fora do checkout. Ele rejeita alterações fora dos arquivos previstos e registra pré-checagens alcançáveis, `integrar` aplica somente proposta íntegra com pré-checagem executada e aprovada, após conferir plano, ramo e árvore. A microtask ainda não é concluída nem tem evidência completa. O worktree é isolamento de arquivos, não prova de contenção completa das ferramentas ou da rede.

O despacho grava uma intenção antes de chamar o Codex e registra o PID antes de enviar o prompt. Após interrupção, `recuperar` recusa processo vivo ou não identificável. Uma trava de despacho comprovadamente órfã e vinculada à intenção é arquivada antes da recuperação; travas inválidas ou de outros comandos exigem inspeção. Ausência do grupo não prova que descendentes que saíram dele terminaram, e worktrees órfãos não são removidos automaticamente.

A integração grava uma intenção antes de aplicar o patch. `recuperar` reconhece a árvore anterior ou a árvore esperada; se a árvore for diferente de ambas, recusa e preserva as alterações para inspeção.

Após integrar, `revisar-microtask` executa uma revisão separada em leitura e `feito` avança o checkpoint somente com pré-checagem e revisão aprovadas na mesma árvore. Quando há Provar, testes existentes apontados por garantias da base que não foram alterados precisam passar antes da construção, com comando restrito ao arquivo. O provador escritor deve compartilhar um critério com comando de teste com o implementador e pode registrar a prova do vermelho e os blobs de teste antes do escritor, cujo fechamento exige que os mesmos testes passem; mudanças apenas de formatação JS/TS são aceitas quando a sintaxe e os comentários permanecem iguais; Para alterar o conteúdo de um teste após o vermelho, `node bin/hii.mjs vermelho --refazer <execucao> --microtask <provador>` executa os testes atuais sobre a árvore anterior à implementação e exige nova revisão. Encerramento de fases e laço ainda não estão integrados.

O reparo usa o motivo da revisão reprovada, segue o mesmo conjunto de arquivos e respeita `MOTOR_REPARO_VOLTAS` (padrão 2). A nova revisão considera o diff completo desde o início da microtask. O laço automático e a revisão de plano ainda não estão integrados.

A assinatura do plano também vincula a cadeia de fases. Assinaturas criadas antes dessa vinculação não são consideradas vigentes. Como a revisão do plano ainda não está integrada, é necessário abrir uma nova execução e assinar novamente.

A suíte `npm test` requer Node.js e Python 3; ela executa os testes Node e os testes Python das ferramentas de auditoria em ambiente temporário.

A coleta deriva verificadores obrigatórios do perfil e dos arquivos do diff real: comandos omitidos impedem aprovação, mesmo que os critérios declarados passem. Para alterar manifesto ou configuração reconhecida, o plano assinado deve incluir `alteracoesConfiguracao: [{"arquivo":"package.json","motivo":"justificativa da alteração"}]`, e o arquivo deve estar previsto em uma microtask escritora. A evidência preliminar exige verificadores obrigatórios identificados e planejados na base e na árvore final, sem dispensas; caso contrário, bloqueia a aprovação. Quando a guarda anti-sabotagem identificar alteração legítima de régua, inclua também no plano assinado `aceitesDeRegua: [{"arquivo":"package.json","motivo":"justificativa específica da mudança de configuração"}]`. O aceite vale apenas para o arquivo declarado, aparece no fecho e não dispensa achados de padrões suspeitos. Fechos anteriores a esse registro precisam ser refeitos. A lista desses arquivos não é exaustiva; perfil manual não prova ausência de outros validadores. Para configurações reconhecidas alteradas, o relatório inclui o perfil e os verificadores derivados da base (commit ou árvore do índice) em um worktree temporário; essa comparação é diagnóstica, pois comandos iguais podem ter semântica diferente. A descoberta percorre os diretórios ancestrais dos arquivos tocados e reconhece perfis de linguagens distintas por projeto. Um perfil local explícito ou Codefox continua global; linguagens e marcadores fora do catálogo não são detectados. IDs repetidos não podem ser dispensados por uma substituição ambígua. Relatórios anteriores à versão 11 precisam ser coletados novamente; rascunhos anteriores a essa verificação precisam ser gravados novamente antes da assinatura.

Para uma tentativa nova que registrou sessão e posto, consulte `node bin/hii.mjs medicao --execucao <id> --tentativa <id-da-tentativa> --sessoes <diretorio-de-sessoes>`. O comando busca o arquivo pelo ID, confere plano e caminho registrado e retorna tokens por modelo quando completos. A contagem não inclui a sessão condutora ou sessões filhas; preço desconhecido resulta em equivalente de API nulo, não em custo zero. O vínculo por caminho de worktree removido não comprova autoria, e a tradução Windows/WSL não é automática.

Para consolidar apenas as tentativas registradas, execute `node bin/hii.mjs medicao --execucao <id>`. Como o adaptador usa `codex exec --ephemeral`, a consulta padrão lê uso do checkpoint; `--sessoes <diretorio>` seleciona explicitamente transcripts persistidos quando disponíveis. O modelo solicitado pode ser desconhecido e não prova o modelo efetivamente usado; campos ausentes permanecem nulos. O relatório invalida o total se alguma sessão estiver ausente, incompleta ou repetida, e soma valores de tabela com precisão decimal somente quando todas as tarifas necessárias são conhecidas. O campo separado `gate` lê os diários locais de revisões, inclusive rodadas falhas, e apresenta soma de eventos conhecidos mesmo quando há despachos incompletos; essa soma parcial não é deduplicada; ele não soma automaticamente esses valores às tentativas. Sessão condutora, filhos e falhas não registradas ficam fora, e uma interrupção abrupta pode deixar o uso desconhecido. Não é custo total nem faturamento.

Se o processo do gate for interrompido, use `node bin/hii.mjs recuperar --gate <id>` após os processos associados terem encerrado. A recuperação verifica a intenção, o diário, a árvore e os PIDs e grupos registrados; quando não consegue identificá-los, recusa e exige inspeção. Processos que abandonaram o grupo não podem ser detectados por essa verificação, e o uso de uma chamada interrompida pode ser desconhecido.

Para rodar a suíte com ambiente temporário, use `npm test`. O runner limita variáveis herdadas e separa os diretórios de estado; ele não isola rede nem sistema de arquivos. Comandos diretos como `node --test` não recebem automaticamente esse ambiente.

A origem histórica é privada. No GitHub Actions, a auditoria cruzada exige o segredo de leitura `HII_CLAUDE_READ_TOKEN`; sem ele, a etapa aparece como ignorada e o resumo registra a ausência. Suíte verde não implica que a comparação com a origem foi executada.

Após evidência e gate preliminar aprovados e vigentes, `node bin/hii.mjs aval --assinar <id>` permite assinar o resultado com a chave fixada na abertura, em terminal interativo. `aval --verificar <id>` verifica o vínculo com plano, evidência, gate e árvore atuais. A assinatura comprova posse da chave; não comprova identidade humana, não fecha fases e não certifica a execução.
