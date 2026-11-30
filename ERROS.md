# Defeitos e pendências do porte

## HC-001 — despacho original depende de Claude

**Aberto.** O harness de origem usa protocolo, lista de ferramentas e configuração MCP do Claude. Não equivale ao Codex. Há adaptador Codex para leitura e escrita, com chamada real de escrita em fixture temporária, e o harness extraído encaminha ao adaptador com teste offline. Tetos em dólares são recusados. Validar isolamento, cancelamento, timeout, formato de saída e custos antes de habilitar o ciclo completo.

## HC-002 — confirmação humana depende do transcript Claude

**Aberto.** O aval original lê formato e sessão do Claude. É necessário mecanismo verificável para Codex; não aceitar transcript inventado ou autorização inferida. A cópia local agora recusa a busca legada, mas ainda não possui prova de autorização Codex. Em uma sessão real, o identificador da chamada só apareceu no transcript depois de seu retorno; portanto não é prova disponível ao comando enquanto executa.

## HC-003 — isolamento de arena não é portátil

**Aberto.** O hook do laboratório é específico do Claude. Uma prova com perfil de permissões do Codex bloqueou leitura externa, symlink, rede de shell e leitura da credencial; uma chamada real também exercitou o perfil. O perfil ainda não foi integrado ao executor completo nem auditado para todos os canais de ferramenta. Não atribuir validade aos resultados antes de testar o conjunto.

## HC-004 — suíte de referência falha no checkout parcial

**Aberto.** Ao copiar núcleo e testes, 808 passaram, 46 falharam e 128 foram pulados em 982 testes. A cópia omite skills e configuração privada do Claude; várias asserções também são específicas desse provedor. Classificar cada falha e portar testes aplicáveis, sem remover cobertura só para ficar verde.

## HC-005 — gastos ainda não mensurados

**Aberto.** Os despachos registram tokens e, para modelos suportados e identificados, calculam um equivalente pela tabela oficial da API padrão. Isso não é faturamento da assinatura ChatGPT. Ainda falta medir a sessão principal e integrar a medição ao ciclo completo; tokens sem tarifa verificável resultam em custo desconhecido.

## HC-006 — negação escondia risco posterior

**Corrigido localmente.** `ajustar relatorio sem migration mas alterar auth` era classificado como direto: a negação eliminava toda a oração, inclusive o risco após “mas”. O classificador agora separa conectivos contrastivos; há teste de regressão. Trata-se de heurística inicial, não do classificador completo da origem.

## HC-007 — custo desconhecido tratado como zero em agregação de revisão

**Aberto.** No código de origem `motor/lib/comandos.mjs` há agregações que convertem `custoUsd: null` para zero. Isso não prova custo zero e invalida freio e comparação por custo. Na cópia local, a agregação da revisão de PR e o acumulado do laço propagam custo desconhecido; a retomada e o gate recusam quando não podem verificar o limite. Uma verificação local cobre custo desconhecido, inválido e soma conhecida; ainda falta revisar os demais caminhos e integrar a medição ao ciclo publicado. A cópia local ainda não está versionada.

## HC-008 — término de subprocessos do Codex

**Parcialmente corrigido.** O adaptador usa grupo de processos POSIX e encerra o grupo no timeout e no fechamento; teste cobre subprocesso no mesmo grupo. Um descendente pode criar outro grupo ou sessão, portanto a contenção completa ainda não está demonstrada. O despacho escritor usa o sandbox do Codex, mas a contenção de descendentes fora do grupo ainda precisa ser demonstrada; no Windows o despacho é recusado.

## HC-009 — gates públicos podem contaminar a arena

**Aberto.** Os casos e testes estão no repositório público. A separação de diretórios não impede que competidores leiam a arena ou a cópia na rede. Para validar uma rodada é preciso comprovar a barreira de leitura e de rede para ambos e executar o gate isoladamente após cada entrega.

## HC-010 — saída prematura aprova gate sem testes

**Corrigido.** Uma entrega com `process.exit(0)` no import fazia o Node reportar sucesso sem executar os testes. O gate exige as contagens esperadas, todas aprovadas, sem testes ignorados ou cancelados. Teste de regressão cobre o cenário. Essa checagem não equivale a um sandbox à prova de código deliberadamente hostil.

## HC-011 — clone da arena apontava para a pasta da base

**Corrigido.** O clone expunha o caminho local do repositório-base no remote `origin`. O preparador remove esse remote e um teste verifica a ausência. Ainda é obrigatório isolar a leitura do restante do filesystem.

## HC-012 — testes herdados podem lançar o provedor real

**Aberto.** Testes da origem configuram o binário falso de Claude, que o adaptador Codex ignora. Uma suíte foi interrompida ao identificar o risco; não há medição de custo dessa tentativa. O adaptador agora recusa binário padrão sob `node --test`; a execução seguinte usou `HII_CODEX_BIN=/usr/bin/false`. Resta portar os mocks da suíte herdada.

## HC-013 — limite monetário não suportado pelo Codex CLI

**Aberto.** O ciclo herdado passa teto em dólares a cada despacho. A CLI disponível não informa custo faturado nem permite impor esse teto; o adaptador recusa esses despachos. Tokens foram observados em chamadas reais e permitem calcular um equivalente pela tabela da API em condições explícitas, mas não comprovam gasto da assinatura nem garantem teto durante a chamada. Foi adicionada uma função separada para avaliar um freio de equivalente entre despachos, com limites decimais explícitos e recusa de dados incompletos. Ela não impõe teto durante a chamada, não mede cobrança e ainda não está ligada ao laço. A prévia do laço na cópia local foi corrigida para dizer que o limite faturado não é verificável, em vez de apresentá-lo como freio garantido. O ciclo completo não deve contornar a recusa de teto rígido silenciosamente.

## HC-014 — documentação ocultava risco explícito

**Corrigido no núcleo em porte.** O classificador original tratava qualquer lista apenas de arquivos de documentação como simples antes de verificar o objetivo. Um pedido para alterar autenticação era rebaixado caso viesse com `README.md`. A prioridade agora é detectar risco e contrato incerto antes da exceção documental. O teste em `test/modo.test.mjs` cobre o caso.

## HC-015 — gate não verificava mudança da árvore durante a coleta

**Corrigido.** O gate comparava apenas resultado do processo e podia aprovar uma cópia que já não correspondia à entrega. Agora calcula fingerprint de caminhos, modos, links e conteúdo antes da cópia, confere a cópia e verifica a árvore novamente ao final; alteração reprova. Há teste que modifica um arquivo durante o gate. Isso não impede um processo adversário de alterar e restaurar exatamente o conteúdo entre as leituras.

## HC-016 — desativar `code_mode_host` inutiliza shell do Codex

**Corrigido na configuração em teste.** A desativação dessa feature fez a execução real responder sem criar arquivo e relatar `code-mode host is disabled`. O perfil não a desativa mais; ainda é necessário verificar o isolamento de todas as ferramentas disponíveis, não apenas do shell.

## HC-017 — criação da onda removia diretório preexistente

**Corrigido no núcleo portado.** A origem removia recursivamente uma pasta temporária derivada do ID antes de criar a onda, sem verificar se pertencia à execução; IDs fora do contrato também podiam gerar caminhos indevidos. A implementação valida IDs, cria diretório único com `mkdtemp` e só remove worktrees registrados pelo processo. Testes cobrem ID inválido, limpeza alheia e preservação de pasta preexistente. Uma interrupção pode deixar diretórios temporários órfãos, que não são apagados automaticamente.

## HC-018 — identificador de lente permitia sair da pasta de vereditos

**Corrigido no núcleo portado.** Um rótulo com `../` gravava o JSON fora de `lentes/`, reproduzido em diretório temporário. Os identificadores agora são validados e uma pasta de lentes que seja symlink é recusada. Testes cobrem travessia e symlink. A checagem de symlink não elimina uma troca concorrente entre validação e escrita; o diretório de estado deve permanecer protegido das ferramentas.

## HC-019 — gate de lotes aprovava sem veredito ou cobertura classificada

**Corrigido no núcleo portado.** A origem retornava `APPROVED` para lista vazia; um veredito desconhecido podia ainda mascarar um `BLOCKED` posterior. Se a lista de produção não vista fosse omitida, arquivos omitidos também podiam manter aprovação. Agora a consolidação recusa ausência e valor inválido, `BLOCKED` prevalece e cobertura sem classificação é tratada conservadoramente. A decisão do gate para quando há produção não vista, evitando que um `CONDITIONAL` de cobertura seja tratado como liberação. Testes cobrem os cenários e o encadeamento da decisão.

## HC-020 — schema do veredito incompatível com Codex

**Corrigido na branch.** O schema herdado usava `if`/`then`, rejeitado pela saída estruturada do Codex. A versão adaptada usa o subconjunto aceito e a validação local continua exigindo critério conhecido para `BLOCKED`. Uma chamada real com o schema adaptado retornou JSON e passou pela validação local; há testes automatizados.

## HC-021 — erro do provedor era ocultado

**Corrigido na branch.** O adaptador ignorava o conteúdo de eventos `error` e mostrava apenas erro genérico. Agora preserva a mensagem com redação de segredos conhecidos; o teste cobre o caso.

## HC-022 — saída de ferramentas podia gravar segredos no log

**Parcialmente corrigido.** Os logs JSONL são redigidos por chave e por valores de variáveis sensíveis conhecidas, além de padrões comuns de Bearer; o arquivo é criado com modo 0600. A redação não garante detecção de todo segredo possível, e a saída estruturada consumida pelo motor ainda exige revisão de fluxo.

## HC-023 — skill não comprova execução do ciclo do motor

**Aberto.** O prompt da arena pede a skill `$hii`, mas a skill disponível usa o classificador e orientações; não executa o ciclo completo herdado. Além disso, o perfil nega às ferramentas a credencial e a rede, e ainda não foi demonstrado como despachos internos do motor operarão sob esse perfil sem abrir acesso ao competidor. O comparador agora exige uma evidência declarada da execução do ciclo e continua exigindo isolamento validado; esses campos não autenticam a evidência sozinhos. O executor permanece bloqueado até integração e validação reais.

## HC-024 — esforço dos perfis não chegava ao Codex

**Corrigido no adaptador.** O motor escolhia `effort` por papel e risco, mas o despacho não transmitia essa escolha. O adaptador agora valida o nível e o envia como `model_reasoning_effort`, registrando o valor solicitado; teste verifica os argumentos e rejeita configuração inválida. A aceitação efetiva continua sujeita ao modelo e à versão da CLI.

## HC-025 — uso de múltiplos turnos era subcontado

**Corrigido no adaptador.** O último evento `turn.completed` substituía os anteriores. Agora contadores presentes em todos os turnos são somados; métricas ausentes ou inválidas não são inventadas, e um turno sem uso torna o agregado desconhecido. O teste cobre dois turnos e ausência de métricas.

## HC-026 — operações de arquivo não são atômicas sob falha ou concorrência

**Aberto.** O módulo herdado verifica o pedido inteiro antes de executar e recusa caminhos fora do escopo e symlinks observados. Porém uma falha durante a aplicação pode deixar operações anteriores aplicadas, e a validação de caminhos não impede troca concorrente entre verificação e uso. O retorno informa as operações aplicadas e a recusa; não se deve descrever esse conjunto como transação atômica ou usá-lo em diretório que outro processo possa alterar simultaneamente. A aplicação extraída agora tenta reverter operações anteriores após falha e relata falhas da reversão; exclusões usam reserva temporária até terminar o lote. Testes cobrem falha intermediária e destino criado antes da movimentação; a criação exclusiva do destino evita sobrescrevê-lo. Isso ainda não garante recuperação após interrupção abrupta nem protege contra trocas concorrentes de caminhos. São necessários mecanismos de isolamento e recuperação verificável para fechar o achado.

## HC-027 — comparador aceitava notas impossíveis

**Corrigido.** A comparação aceitava qualquer número finito como nota de inteligência ou qualidade. Ela agora exige a escala de 0 a 10 e rejeita números fora dela. A nota ainda depende de avaliação cega e de evidência cuja autenticidade não é verificada pelo comparador.

## HC-028 — medição por sessão não comprova todos os processos

**Aberto.** Os registros de uma sessão Codex permitem calcular o equivalente das respostas presentes, com deduplicação e validação de modelo e tokens. Isso não prova que o arquivo contém todas as respostas ou que sessões filhas foram incluídas. A arena precisa associar e conferir as sessões e despachos de cada execução antes de apresentar um custo total.

## HC-029 — registro de uso sem identidade da sessão

**Corrigido.** A medição aceitava registros sem identificador de sessão ou anteriores aos metadados, impedindo conferir a qual sessão pertenciam. Agora exige metadados anteriores e identificador coincidente em cada registro; testes cobrem os dois casos. Isso não autentica a origem do arquivo.

## HC-030 — identificadores de estado podiam atravessar diretórios

**Corrigido no núcleo extraído.** Identificadores de execução eram concatenados ao diretório sem validação, e a revisão do plano também compunha caminhos. A versão extraída e a cópia local do ciclo exigem identificador simples e revisão inteira positiva. O teste público verifica persistência e rejeição de travessia; 130 testes selecionados do núcleo local passaram após a aplicação. A cópia local não está versionada. A integração do ciclo completo e a resistência a trocas concorrentes de diretório ainda precisam ser verificadas.

## HC-031 — comparação aceitava execução não concluída

**Corrigido.** O comparador não verificava `ok` e podia aceitar métricas declaradas para um competidor cuja execução falhou. Agora exige conclusão de ambos e há teste de regressão. Isso não autentica os dados declarados.

## HC-032 — modelo não chegava ao runtime isolado

**Corrigido na preparação da arena.** O modelo selecionado no executor não era passado ao ambiente de ferramentas do HII, o que poderia deixar despachos internos sem modelo identificável para medição. O ambiente e o perfil agora propagam o modelo validado. A execução interna completa ainda não está integrada nem comprovada.

## HC-033 — ausência da referência dispensava critérios derivados

**Corrigido no núcleo extraído e na cópia local.** Sem documento de critérios derivados, a conferência retornava listas vazias, que o fluxo interpretava como ausência de divergência. Agora registra referência ausente como bloqueio. Teste cobre ausência; a compatibilidade com os fluxos herdados ainda precisa ser validada na integração.

## HC-034 — nome de arquivo interpretado como opção de pré-checagem

**Corrigido no núcleo extraído e na cópia local.** Um arquivo cujo nome começa com hífen era passado como argumento à ferramenta e poderia ser interpretado como opção. A pré-checagem agora recusa o comando escopado nesses casos, inclusive quando há outros arquivos; não declara a verificação executada. O fluxo também impede que a recusa recaia no comando completo. Testes cobrem ESLint, Prettier e Jest e a ausência de execução pelo caminho alternativo.

## HC-035 — ajuste automático seguia symlink para fora da árvore

**Parcialmente corrigido.** A seleção de arquivos para ajuste agora rejeita caminhos absolutos, travessia e symlinks em qualquer componente observado; o teste cobre arquivo externo e diretório symlinkado. A validação não elimina troca concorrente após a verificação, e o diretório de execução da pré-checagem e do ajuste agora também é conferido contra symlinks observados. O lint dos testes e a leitura de configuração para diagnóstico também rejeitam symlinks observados. A cópia do ciclo segue local e não publicada.

## HC-036 — modo herdado grava APPROVED sem revisão

**Parcialmente corrigido na cópia local.** Novas dispensas registram `DISPENSADO` em vez de `APPROVED`. O laço e o fecho recusam tratar registros de origem `so-execucao` como gate liberado quando o modo não está ativo; isso também cobre registros antigos com `APPROVED` nesses consumidores. A verificação local cobre registro, modo ativo/inativo e árvore divergente, e 130 testes selecionados passaram. O gerador e o classificador de registro estão publicados no núcleo extraído; os consumidores alterados continuam apenas na cópia local. Falta auditar todos os consumidores e integrar a distinção à arena e ao certificado antes de fechar o achado.

## HC-037 — harness mantinha sintaxe e promessa de isolamento anteriores

**Corrigido no núcleo extraído e na cópia local.** O prompt agora invoca skills pela sintaxe `$nome`; o aviso de `node_modules` externo não afirma uma política `--restricted` que o adaptador Codex não implementa. Teste verifica ambos. A cópia local permanece não versionada.

## HC-038 — lente aceitava escopo escritor

**Corrigido no núcleo extraído e na cópia local.** A lente de microtask encaminhava o escopo do chamador sem exigir leitura, apesar de seu contrato de revisão. Agora recusa despacho que não seja `read-only`. Testes cobrem a recusa e o fluxo estruturado offline; a integração ao ciclo completo continua pendente.

## HC-039 — refino herdava modelo anterior e escopo não validado

**Corrigido no núcleo extraído e na cópia local.** O fallback do refino indicava modelo de outro provedor, e o especialista escolhido não tinha escopo escritor verificado. A configuração agora identifica o modelo padrão da CLI Codex, e o refino recusa especialista sem escopo de escrita. Teste offline exercita despacho ao adaptador. A integração do ciclo completo ainda depende da cópia local não versionada.

## HC-040 — revisão de lentes aprovava ausência e esperava sinal inexistente

**Corrigido no núcleo extraído e na cópia local.** A consolidação retornava `APPROVED` sem lentes ou para veredito desconhecido. Agora recusa ambos. A coordenação aguardava sinal de aquecimento de cache que o adaptador Codex não emite; as lentes são despachadas em paralelo, sem prometer economia de cache. Testes offline cobrem dois despachos read-only e consolidação; a integração ao ciclo completo ainda está pendente.

## HC-041 — limite inválido podia eliminar lentes

**Corrigido no núcleo extraído e na cópia local.** `MOTOR_MAX_LENTES=0`, valores negativos ou não numéricos podiam produzir seleção vazia ou incompleta sem erro claro. Agora o limite deve ser um inteiro positivo; teste executa importações isoladas com valores inválidos. A integração do ciclo completo continua pendente.

## HC-042 — lentes ausentes podiam manter aprovação

**Parcialmente corrigido.** O fluxo herdado podia consolidar `APPROVED` quando uma lente não respondia em risco não alto ou ficava fora do teto. A função extraída marca a cobertura incompleta, preserva `BLOCKED` e não mantém `APPROVED`; a cópia local a aplica nos fluxos de revisão e PR. O teste cobre a consolidação, mas os fluxos completos e a apresentação no certificado ainda precisam ser validados antes de fechar o achado.

## HC-043 — aprendizado promovido com revisão incompleta

**Parcialmente corrigido.** O ciclo podia promover aprendizado dos vereditos recebidos mesmo quando outra lente falhava, não era selecionada ou a cobertura estava incompleta. A função extraída exige registros estruturados completos e ausência de lacunas; a cópia local usa a regra. O teste também confirma que cobertura incompleta para a decisão do gate. A integração do ciclo e do certificado ainda não foi validada de ponta a ponta.

## HC-044 — fase aplicável podia desaparecer por falta de especialista

**Corrigido no núcleo extraído e na cópia local.** Uma fase com especialista inexistente ou sem especialista selecionável podia ser omitida. A cadeia agora recusa essa configuração, com teste para referência inexistente. A validação de todas as expressões de gatilho e a integração com o ciclo completo ainda precisam ser auditadas.

## HC-045 — condição inválida podia ocultar fase

**Corrigido no núcleo extraído e na cópia local.** Condições desconhecidas e gatilhos sem especialista eram tratados como condição falsa. A cadeia agora valida todas as alternativas antes de avaliá-las e recusa sintaxe, limite ou especialista inválido. Testes cobrem inclusive alternativa inválida após `sempre`; a integração do ciclo completo continua pendente.

## HC-046 — fases com identificador duplicado

**Corrigido no núcleo extraído e na cópia local.** A configuração aceitava fases ativas com o mesmo identificador, o que poderia confundir o acompanhamento por fase. Agora a cadeia recusa identificadores vazios, não textuais ou duplicados. Teste cobre duplicidade; a integração completa permanece pendente.

## HC-047 — timeout de verificação deixava subprocessos ativos

**Parcialmente corrigido.** O executor de comandos encerrava somente o processo principal. Em sistemas POSIX agora cria grupo próprio e sinaliza o grupo ao atingir o tempo limite e ao fechar; teste cobre subprocesso que tentaria escrever depois do timeout. Um descendente que crie outra sessão ou grupo pode escapar, e a contenção equivalente no Windows não está demonstrada. A cópia local do ciclo não está versionada.

## HC-048 — namespace de processos incompatível com perfil real da arena

**Parcialmente mitigado.** Foi adicionado modo opcional `conterDescendentes` usando namespace de PID do Bubblewrap, sem fallback silencioso. Testes locais incluem descendente com `setsid`, timeout e controle de escrita; uma chamada Codex real read-only funcionou. Porém, com o perfil real de escrita da arena, a variante com `/proc` privado falhou ao montar o sandbox interno, e a variante usando `/proc` do host expirou sem criar o arquivo. O mesmo perfil sem o namespace adicional passou no controle. O modo adicional não está ativado na arena; a chamada que expirou não informou uso. O preflight agora testa o sandbox nativo do Codex com processo `setsid` iniciado e escrita de controle; testes locais também cobrem timeout. Uma chamada real pela ferramenta de shell confirmou o mesmo cenário com o perfil da arena. Porém, no runner do GitHub um descendente sobreviveu ao timeout. O preflight agora também testa timeout e recusa a execução se o descendente sobreviver ou se a sonda não completar; o teste compara a decisão com uma sonda independente. Isso evita declarar pronto um ambiente vulnerável, mas não corrige o isolamento no runner nem cobre todos os canais; a arena ainda não está pronta. O namespace de PID, por si, não é isolamento de rede ou de arquivos.

## HC-049 — identidade do arquivo de aprendizados não era conferida

**Corrigido no núcleo extraído e na cópia local.** O leitor usava o nome derivado da chave, mas aceitava conteúdo cuja identidade de repositório fosse diferente. Agora recusa o arquivo divergente. Teste cobre isolamento entre dois repositórios e conteúdo adulterado; concorrência e promoção pelo ciclo completo ainda precisam ser validadas.

## HC-050 — decisão opcional usava provedor externo

**Parcialmente corrigido.** A segunda opinião foi adaptada para usar exclusivamente Codex em modo read-only, com respostas booleanas estruturadas sem probabilidades inventadas. Ela só acrescenta revisão; falha em modo `aplicar` solicita revisão preventiva. A cópia local foi conectada ao novo contrato, mas permanece não versionada. O uso é registrado na decisão e incorporado ao estado do ciclo local, com deduplicação por id e cobrança real desconhecida. A soma total, o freio e a integração de ponta a ponta ainda precisam ser validados antes de habilitar a capacidade completa.

## HC-051 — relatório de agentes não consolidava equivalentes Codex

**Parcialmente corrigido.** Uma função extraída soma os equivalentes calculados dos despachos identificados, inclusive modelos diferentes, e recusa total quando há dados ausentes ou sessão duplicada. A cópia local usa a função no relatório e não apresenta zero como cobrança quando nenhum valor foi informado. Sessão condutora, orçamento e ciclo completo ainda não estão integrados; a cópia local não está versionada.

## HC-052 — árvore descartável podia seguir diretório symlinkado

**Parcialmente corrigido no núcleo extraído e na cópia local.** O refazer de testes aceitava caminhos sem validar travessia e podia criar o link de `node_modules` através de um diretório symlinkado na árvore descartável. Agora recusa caminhos absolutos ou com `..` e não cria o link por componentes symlinkados observados. Testes cobrem árvore real, travessia e alvo externo. Trocas concorrentes e a integração completa da prova de vermelho ainda precisam ser avaliadas.

## HC-053 — revisão incremental podia pular lente sem histórico completo

**Corrigido no núcleo extraído e na cópia local.** Sem vereditos anteriores identificáveis para todas as lentes, a seleção incremental podia pular verificações. Agora ela reexecuta todas se o histórico estiver ausente, incompleto, duplicado ou inválido. Testes cobrem esses casos e lotes ligados a achados abertos. A integração do ciclo completo continua pendente.

## HC-054 — prévia do laço anunciava limite que a CLI não garante

**Corrigido na cópia local.** A prévia apresentava o valor em dólares como freio de segurança, embora o Codex CLI não ofereça limite rígido de gasto nem cobrança faturada verificável. A mensagem agora declara essa limitação. Um teste offline local abre execução, gera e aprova plano, despacha um binário Codex falso, verifica o uso registrado e confere a prévia; ele não valida o gate, a autorização humana nem a arena. O código e o teste continuam na cópia local não versionada.

## HC-055 — medição local ainda procurava transcripts do provedor anterior

**Parcialmente corrigido na cópia local.** A busca automática de pastas da sessão condutora e de runs do formato anterior foi desativada, com retorno explícito de medição indisponível; não é mais atribuída ao Codex uma medição desse histórico. O caminho declarado para sessões usa `CODEX_HOME/sessions`. Teste local cobre isolamento e custo total desconhecido. Ainda falta associar sessões Codex confiáveis à execução e integrar a medição ao ciclo publicado.

## HC-056 — custo e duração fixos na instrução de desenho

**Corrigido.** A instrução de revisão informava um custo e uma duração fixos sem evidência para o Codex. A orientação de varredura permanece, sem estimar valores que dependem da execução.

## HC-057 — colisão de registros de progresso

**Corrigido no núcleo extraído.** Dois despachos do mesmo processo com o mesmo rótulo sobrescreviam o mesmo registro. Cada abertura agora usa identificador independente; um teste verifica atualização e fechamento de ambos. A integração ao ciclo permanece pendente.

## HC-058 — ambiguidade na mensagem de assinatura do aval

**Corrigido no núcleo extraído.** A serialização concatenava execução e fingerprint com quebras de linha sem recusá-las nos campos; entradas ambíguas poderiam produzir a mesma mensagem. A função agora rejeita campos vazios ou com quebras de linha e testes verificam que assinatura de outra execução ou árvore não confere. A assinatura depende de chave confiável fixada e de integração do ciclo; não prova automaticamente a autoria de uma mensagem da sessão Codex.

## HC-059 — nome previsível da escrita temporária

**Corrigido no núcleo extraído.** A escrita atômica usava o mesmo nome temporário por processo, que podia colidir com outra escrita ou ser um symlink preexistente. Agora cria arquivo exclusivo com identificador aleatório e modo restrito, e limpa o arquivo em caso de falha. Teste cobre symlink no nome anterior e falha de substituição. Isso não torna operações múltiplas transacionais nem resolve HC-026.

## HC-060 — arquivo de teste e documentação contado duas vezes

**Corrigido no núcleo extraído.** Na classificação do escopo da revisão de PR, um arquivo Markdown em pasta de testes era contado nas duas categorias e podia gerar quantidade negativa de arquivos de produção. Agora cada arquivo conta em uma categoria, priorizando teste; testes cobrem a divisão e os portões de PR. A integração ao ciclo permanece pendente.

## HC-061 — registro herdado podia aceitar custo de outra origem

**Corrigido na interface de medição extraída.** O registro de agente para Codex agora mantém a cobrança desconhecida, calcula o equivalente de API a partir do uso e do modelo registrados e não aceita custo informado em campos herdados como cobrança do Codex. A soma rejeita valores negativos e não finitos. A associação da sessão condutora e a integração no ciclo permanecem pendentes.

## HC-062 — custo desconhecido tratado como zero por papel

**Corrigido no núcleo extraído.** O resumo herdado somava apenas custos conhecidos e podia apresentar como total o valor parcial. O resumo agora marca o papel e o total como desconhecidos se algum despacho não tiver custo válido; a sessão condutora desconhecida também impede um total. O equivalente de API permanece separado e a integração ao fecho ainda precisa ser validada.

## HC-063 — teto monetário não numérico podia ser ignorado

**Corrigido no adaptador.** O despacho recusava teto em dólares apenas quando o valor tinha tipo numérico. Agora recusa também strings e outros valores não nulos, em vez de executar sem o limite solicitado. A CLI não fornece garantia de teto faturado; a integração do controle de equivalente entre chamadas continua pendente.

## HC-064 — modelo do perfil do especialista ignorado

**Corrigido no adaptador.** O despacho aplicava o effort do perfil, mas ignorava `spec.perfil.modelo`, usando o modelo do ambiente ou o padrão da CLI. Agora respeita modelo explícito do pedido, depois o modelo do perfil, depois o ambiente; o marcador `padrao-cli-codex` não é passado como nome de modelo. Teste cobre as três situações com CLI falsa. A integração ao ciclo completo ainda não foi validada.

## HC-065 — configuração instalada de contratos ausente

**Parcialmente corrigido no núcleo extraído.** Quando falta configuração instalada, o seletor agora inclui instruções da raiz e dos diretórios dos arquivos informados, priorizando `AGENTS.override.md` em cada diretório e respeitando o limite do payload. Recusa links externos e caminhos que saem do repositório. Testes cobrem texto sem título, symlink externo, escopo, ordem e prioridade. Configurações locais podem desativar herança. Ausência de instruções selecionadas e truncamento agora são avisados pelo seletor, e o refino apresenta os avisos. Arquivos de instrução detectados mas ilegíveis ou externos são recusados. Ainda faltam nomes alternativos, instruções globais e integração com o ciclo e os demais consumidores. A configuração particular da origem não foi copiada.

## HC-066 — skills e auxiliares não preservam o fluxo da origem

**Aberto.** As skills publicadas resumem orientações, mas não chamam o ciclo completo da CLI. O checklist agora explicita cenários do pedido, preservação de contrato, autorização e dados sensíveis, mas isso é orientação e não validação automática. A skill específica de refino e os auxiliares determinísticos de revisão de PR da origem não estão publicados. Os comandos de plano, despacho, gate e fecho descritos na origem ainda não estão disponíveis na CLI pública. É necessário adaptar os fluxos ao Codex e testar suas referências, preservando a autorização do usuário para publicação e efeitos externos. A skill atual não comprova execução do motor na arena (HC-023).

## HC-067 — instrução detectada podia ser ignorada silenciosamente

**Corrigido no fallback extraído.** Uma instrução Codex encontrada, mas quebrada ou externa, podia desaparecer do contrato sem aviso, inclusive quando um override existia. O seletor agora recusa essas situações e sinaliza ausência de seções ou truncamento; o refino apresenta os avisos. Ainda é necessário validar todos os consumidores e o ciclo completo.

## HC-068 — achado de desenho rebaixado por palavra ambígua

**Corrigido no núcleo extraído.** O classificador tratava uma linha como sugestão ao detectar palavras como “validar”, mesmo sem prova de que o requisito estava fora do pedido. Isso podia converter em nota uma correção de contrato. Agora esse rebaixamento exige indicação textual explícita de que a exigência não foi solicitada; achados ambíguos permanecem como correção. Teste cobre o caso. A integração ao gate completo permanece pendente.

## HC-069 — consumidor local podia escapar por symlink

**Parcialmente corrigido no núcleo extraído.** A leitura de um consumidor apresentado como caminho local seguia symlink para fora da árvore sem aplicar a verificação de origem exigida para checkout externo. Agora resolve o caminho e recusa o alvo externo; testes cobrem leitura interna e link externo. Troca concorrente após a validação e integração do ciclo continuam pendentes.

## HC-070 — exemplo particular em diagnóstico público

**Corrigido no conteúdo atual.** Um diagnóstico de contrato continha nomes de projeto da origem. A mensagem foi generalizada, e a tabela de dependências antiga foi substituída por uma análise dos imports do núcleo público. Isso não reescreve o histórico Git já publicado.

## HC-071 — estimativa ocultava tarefas de desenho

**Corrigido no núcleo extraído.** A adaptação para custo desconhecido apresentava zero tarefas de desenho mesmo quando o plano continha projetistas. Agora distingue essas tarefas e informa quantidade de passadas e de agentes como desconhecida quando depende do número de passadas. Teste cobre desenho por ID e por especialista. A integração ao ciclo permanece pendente.

## HC-072 — soma de custo podia resultar em valor não finito

**Corrigido no núcleo extraído.** Custos individuais finitos muito altos podiam produzir `Infinity` ao arredondar ou somar papéis. A agregação agora retorna total desconhecido quando a soma excede a capacidade numérica; teste cobre o caso. Isso não transforma equivalente de API em cobrança.

## HC-073 — pré-checagem insegura podia ser tratada como concluída

**Corrigido no núcleo extraído.** Caminhos externos ou symlinkados, diretórios inseguros e nomes ambíguos podiam ser pulados sem criar motivo de parada, pois o consumidor herdado só examinava comandos reprovados. Agora esses casos retornam `inconclusivos`, e `motivoDaPreChecagem` produz motivo mesmo sem comando executado; pulos legítimos seguem separados. Testes cobrem symlink, opção ambígua e caminho externo inexistente. A ligação ao ciclo publicado e proteção contra trocas concorrentes continuam pendentes.

## HC-074 — veredito desconhecido podia seguir como condicional

**Corrigido no núcleo extraído.** O validador normalizava veredito ausente ou inválido para `CONDITIONAL`, e a decisão podia prosseguir sem achado de correção. O validador agora recusa o valor; a decisão também para quando recebe dado inválido diretamente, inclusive com opção de bloqueio assumido. Testes cobrem ausência, texto desconhecido e tipo inválido. A integração ao ciclo continua pendente.

## HC-075 — requisito por critério sem lista de evidências parecia coberto

**Corrigido no núcleo extraído.** Ao conferir requisitos associados a um critério, a ausência da lista de evidências deixava `semProva` vazio. Agora ela é registrada como falta de prova, assim como critério não executado ou reprovado; um critério aprovado continua aceito. Testes cobrem esses cenários. A existência do título de um teste, isoladamente, não comprova sua execução, e a integração ao fecho permanece pendente.

## HC-076 — título de teste pulado ou de grupo aceitava prova

**Parcialmente corrigido no núcleo extraído.** O detector de títulos incluía grupos e chamadas `skip`, `todo`, `only` ou `failing`, permitindo associar um requisito a algo que não prova seu comportamento. O detector agora aceita somente chamadas de teste sem esses modificadores; teste cobre os casos. A análise ainda é textual: opções de skip, marcadores e estruturas de outras linguagens podem não ser detectados, e encontrar um título não demonstra execução. A ligação entre teste executado, resultado e requisito precisa ser comprovada no ciclo.

## HC-077 — perfil inválido podia tornar teto declarado informativo

**Corrigido no núcleo extraído.** O leitor ignorava JSON inválido e valores inválidos em `maxArquivosPorEntrega`, retornando um teto apenas informativo; a verificação também aceitava configuração não numérica. Agora ausência do arquivo ou do campo continua informativa, mas perfil ilegível/inválido e valor explícito inválido são recusados. Essa decisão difere deliberadamente do teste original E-274 para perfil inválido e exige adaptação do fluxo de erro no ciclo. Testes cobrem tetos válidos, ausência, entradas inválidas e o corte por dependências.

## HC-078 — troca de binário com mesmo nome não era detectada

**Corrigido no núcleo extraído.** A comparação de critérios escopados usava apenas o nome final do executável, aceitando um caminho diferente com o mesmo nome. Agora exige o mesmo binário declarado; teste cobre a troca. A integração ao plano permanece pendente.

## HC-079 — critério escopado podia omitir arquivos previstos

**Corrigido no núcleo extraído.** A comparação aceitava qualquer subconjunto não vazio dos arquivos previstos, mesmo quando o comando derivado selecionava outros arquivos também. Agora exige o conjunto selecionado pelo escopo derivado; teste cobre omissão e cobertura completa. É uma regra mais estrita que a origem E-282, que aceitava alguns subconjuntos; substituições justificadas seguem pelo mecanismo explícito do plano. Integração do ciclo pendente.

## HC-080 — consumidor aceitava dispensa de fase inválida

**Corrigido no núcleo extraído.** A validação do plano recusava dispensas inválidas, inclusive da fase de construção, mas os consumidores de `dispensasDoPlano` não revalidavam os dados recebidos. Agora a leitura recusa a estrutura inválida antes de remover fases. Testes cobrem fase proibida, justificativa vazia, duplicidade e formato inválido; a integração com o fecho continua pendente.

## HC-081 — menção no corpo aceitava seção Markdown inexistente

**Parcialmente corrigido no núcleo extraído.** A conferência aceitava qualquer ocorrência textual como seção. Para Markdown, agora exige título de seção fora de bloco de código; testes cobrem título, menção no corpo e bloco cercado. Para outros formatos, a busca continua textual. Isso comprova apenas que a seção existe, não autoria nem aprovação humana; o controle de acesso aos arquivos e o aval Codex ainda dependem de integração.

## HC-082 — data inexistente de decisão era aceita

**Corrigido no núcleo extraído.** A validação aceitava datas normalizadas pelo interpretador, como dia inexistente no mês. Agora exige que a data resultante seja exatamente a informada; testes cobrem ano bissexto e datas inválidas.

## HC-083 — conferência de valores aceitava resposta não booleana

**Corrigido no núcleo extraído.** A preservação tratava qualquer retorno verdadeiro em JavaScript como conferência aprovada, inclusive objeto de erro ou texto. Agora exige `true` booleano explícito; teste cobre respostas inválidas e conserva o comportamento de falha fechada. A chamada pelo ciclo completo permanece pendente.

## HC-084 — sugestão de reparo interpretava caracteres de shell

**Corrigido para comandos gerados no núcleo extraído.** A pré-checagem executa argumentos separados, mas a linha de reparo concatenava diretório e argumentos sem escape; ao ser copiada para um shell POSIX, um nome de arquivo poderia executar expansão ou comando extra. A apresentação agora protege cada argumento e diretório. Teste executa a sugestão em fixture temporária com caracteres de shell e verifica os argumentos e a ausência de efeitos extras. Formatos de shell nativo Windows e consumidores externos de registros antigos ainda precisam de validação.

## HC-085 — despacho lia manifesto fora do repositório

**Corrigido para caminhos e links observados.** A detecção de dependências no despacho aceitava diretório vizinho com prefixo igual e seguia links simbólicos externos, permitindo que um manifesto externo influenciasse a seleção de especialistas. A busca agora confere limites lexicais e reais, inclusive o manifesto. `test/despacho-core.test.mjs` cobre travessia, links de diretório e manifesto e o caso interno válido. Trocas concorrentes de links entre a verificação e a leitura e a integração ao ciclo ainda não estão comprovadas.

## HC-086 — válvulas de segurança não estavam disponíveis no núcleo publicado

**Corrigido no módulo isolado.** O porte de `valvulas.mjs` registra mudanças de régua e mantém dispensas usadas nas etapas; variáveis com nomes sensíveis têm seus valores ocultados. A execução paralela de escrita é classificada como válvula, pois pode alterar o isolamento. Os testes cobrem a classificação e a retenção para o certificado. A integração ao ciclo, verificação de aval humano, concorrência e proteção de segredos embutidos em valores não identificáveis continuam pendentes.

## HC-087 — despachos Codex não recebiam política de banco

**Corrigido no harness isolado.** Os despachos de especialistas passam a receber política genérica de acesso a dados, sem copiar conexões particulares da origem. O teste verifica o prompt recebido por um processo simulado. A política é uma instrução, não uma barreira técnica: restrições de ferramentas e de conexões, integração ao ciclo e confirmação do comportamento real do Codex permanecem pendentes.

## HC-088 — refino priorizava vizinhança mesmo em conflito com instruções

**Corrigido no prompt de refino.** Em conflito, o refinador agora recebe instrução para respeitar a ordem de prioridade aplicável e registrar a divergência, em vez de seguir automaticamente a prática local. A skill de refino foi adaptada para execução pelo Codex. O despacho integrado, a lente de regressão e o certificado continuam pendentes.

## HC-089 — classificação de revisão de PR ausente no destino

**Corrigido no componente isolado.** A triagem da origem foi adaptada para o modelo padrão configurado no Codex, com tratamento de `AGENTS.md` como contrato e recusa conservadora de contagens negativas ou fracionárias e diff vazio para arquivos de produção. Os testes cobrem casos proporcionais e incompletos. A obtenção do diff, o despacho das lentes, a guarda de head e a publicação permanecem sem integração; classificação isolada não é revisão realizada.

## HC-090 — triagem podia aceitar diff sem todos os arquivos de produção

**Corrigido para ausência de cabeçalhos identificáveis.** Um diff não vazio de outro arquivo podia ser tratado como prova suficiente para classificar um PR como leve. Agora arquivos de produção ausentes do diff reconhecido forçam faixa pesada. `test/triagem-review-pr.test.mjs` cobre o caso. Ainda é necessário validar integridade de hunks e obtenção do diff no fluxo real; a presença de um cabeçalho não prova conteúdo completo.

## HC-091 — suíte podia herdar estado e configuração reais do motor

**Corrigido no comando da suíte.** `npm test` agora cria diretório temporário, substitui HOME, MOTOR_HOME, CODEX_HOME e diretórios XDG, remove configurações herdadas do motor, Git, opções Node e variáveis com nomes sensíveis, e limpa o diretório ao terminar. `test/suite-isolada.test.mjs` verifica a construção do ambiente. Isso não é contenção de rede nem sandbox de arquivos; execução direta de `node --test` também não usa o wrapper.

## HC-092 — DTO explícito de saída podia perder alerta de contrato

**Corrigido no detector isolado.** Quando todos os caminhos previstos já existiam em um pacote, o ramo de filtragem descartava até uma referência explícita a DTO de resposta/saída. Esse sinal agora é forte; DTO de entrada genérico continua filtrado. `test/contrato-e261.test.mjs` cobre arquivo e diretório existentes, campo somente lido, campo escrito e literal de objeto. A aplicação do alerta no plano e no ciclo ainda precisa ser integrada.

## HC-093 — cobertura de ferramentas ignorava flags sem conhecer a ferramenta

**Corrigido no componente isolado.** A assinatura de cobertura ignorava flags de saída em qualquer binário, mesmo quando poderiam alterar o comportamento. Agora a equivalência é limitada ao Jest identificado e não remove argumentos depois de `--`. `toolsSemCobertura` compara comandos obrigatórios e registra substituições explícitas, sem aceitar apenas um ID igual com comando diferente. `test/derivados-core.test.mjs` verifica os casos E-260 e os negativos. A chamada no plano, a execução e o certificado ainda não estão integrados.

## HC-094 — lista de ferramentas faltantes não distinguia dispensa de comando planejado

**Corrigido na interface de auditoria isolada.** `avaliarCoberturaDeTools` agora devolve separadamente critérios planejados, substituições com motivo e critérios faltantes. Nenhuma categoria comprova execução; o consumidor `toolsSemCobertura` mantém a lista de faltantes por compatibilidade e não deve ser usado sozinho como certificado. A integração ao ciclo continua pendente.

## HC-095 — preservação ignorava tentativa posterior não concluída

**Corrigido no componente isolado.** A preservação procurava a última tentativa concluída, mesmo quando outra tentativa mais recente estava interrompida, em execução ou havia falhado. Agora a tentativa mais recente precisa estar concluída antes de se considerar o fechamento. `test/preservacao-historico.test.mjs` cobre os estados e a mudança de escopo E-258. A sincronização e a reconciliação no ciclo ainda estão pendentes.

## HC-096 — contrato assumido sem marcador de prova e comandos indisponíveis

**Corrigido parcialmente no componente isolado.** Um registro que apenas dizia o número da passada era aceito como contrato assumido. Agora a passada precisa corresponder e conter `prova.verificada === true`; as mensagens não orientam executar comandos ausentes da CLI pública. O marcador sozinho não comprova autoria nem integridade do estado: a verificação de fala Codex, persistência confiável e o fluxo de decisão continuam pendentes (HC-002).

## HC-097 — nome do critério sozinho era aceito como justificativa

**Corrigido no componente isolado.** Uma substituição com texto composto apenas pelo identificador e pontuação era tratada como motivada. A conferência agora exige conteúdo adicional e, quando outro critério faz a substituição, referência explícita ao identificador original. `test/derivados-core.test.mjs` cobre a E-256 e a ausência de justificativa. A presença de texto não prova que a justificativa seja adequada nem que a ferramenta tenha sido executada; plano e certificado integrados permanecem pendentes.

## HC-098 — diagnóstico de módulo ausente seguia caminho simbólico externo

**Corrigido para links observados.** O diagnóstico usava apenas o limite lexical e podia indicar como arquivo da entrega um destino através de diretório ou arquivo simbólico. Agora descarta o diagnóstico quando o caminho ou qualquer candidato de extensão contém link simbólico; testes cobrem caminhos relativos, alias e links, inclusive link sem destino. A pré-checagem continua reprovada quando o comando falha. Troca concorrente de links e integração ao plano permanecem pendentes.

## HC-099 — executor dos testes de origem aceitava casos pulados

**Corrigido no executor controlado.** O script antes aceitava saída com código zero mesmo com testes pulados ou contagem reduzida. Agora exige contadores completos, número esperado por arquivo e zero falhas, cancelamentos, pulos e TODOs; também isola HOME e estado e remove configurações e credenciais herdadas por nome. `test/test_testar_origem_selecionada.py` testa a validação dos contadores. Este resultado continua limitado aos oito arquivos selecionados e não comprova o ciclo completo.

## HC-100 — exemplo de operações podia ser interpretado como solicitação

**Corrigido no parser isolado.** Uma marca dentro de bloco de código ou citação e um JSON posterior não relacionado podiam ser lidos como pedido de mover ou apagar. Agora a marca deve estar fora de bloco ou citação, o JSON deve vir imediatamente após ela e terminar o pedido. `test/operacoes-core.test.mjs` cobre exemplos, JSON separado e conteúdo posterior. A validação de escopo continua necessária e a integração ao ciclo ainda está pendente; a regra não autentica a origem do texto.

## HC-101 — estimativa histórica de despachos ausente e esforço não registrado

**Corrigido parcialmente.** O núcleo calcula mediana de duração e equivalente de API para despachos com especialista, modelo, esforço e sessão identificáveis; sessões duplicadas são descartadas, dados desconhecidos não viram zero e custo faturado permanece desconhecido. O registro de agente passa a guardar o esforço solicitado. `test/estimativa-historica.test.mjs` cobre os casos. A sessão condutora, pré-checagem, gate, paralelismo e ciclo não estão modelados; a estimativa não representa gasto real nem tempo total da entrega.

## HC-102 — caminho externo ocultado por sufixo de contrato

**Corrigido no diagnóstico isolado.** Um caminho absoluto fora da árvore podia deixar de ser avisado porque terminava com o mesmo nome de arquivo declarado no contrato. Agora a dispensa exige correspondência exata. `test/contrato-historico.test.mjs` cobre o caso e controles de rotas HTTP. A distinção textual entre rota e arquivo é heurística e o aviso ainda precisa ser integrado ao planejamento.

## HC-103 — configuração Jest ilegível podia parecer cobertura de testes

**Corrigido para configuração explícita e caminhos observados.** O seletor agora marca como inconclusiva uma configuração explícita que não pode interpretar e recusa diretório do critério ou configuração resolvidos fora da árvore. O motivo acompanha a lista de testes não alcançados. `test/vermelho-core.test.mjs` cobre regex posicional, configuração válida, ausente, caminho externo e link simbólico. Sem configuração explícita ainda há fallback heurístico, e trocas concorrentes de links e execução integrada permanecem pendentes.

## HC-104 — prova podia ser verde sem execução de testes

**Corrigido no componente isolado.** Uma saída conhecida de zero testes era inconclusiva apenas com código diferente de zero; agora também é inconclusiva com código zero. A seleção do Jest também exige configuração interpretável, explícita ou implícita, antes de atribuir alcance aos arquivos. `test/vermelho-core.test.mjs` cobre esses casos. A regra é conservadora: configurações válidas que o parser não entende ficam inconclusivas; não prova que todos os testes declarados rodaram, e a integração ao ciclo permanece pendente.

## HC-105 — comando sugerido para node_modules interpretava nomes pelo shell

**Corrigido para shell POSIX.** O aviso da E-245 interpolava caminhos sem aspas e dependia do diretório corrente; nomes com caracteres especiais podiam alterar o comando. Agora o comando usa caminhos absolutos citados como argumentos literais e rejeita links fora da árvore ou alcançados por diretório simbólico observado. `test/harness-core.test.mjs` executa a sugestão num diretório temporário com instalador simulado. O acesso read-only a dependências externas, a troca concorrente de links e o suporte nativo Windows continuam sem comprovação.

## HC-106 — opção de biblioteca ocultava leitura homônima da entrega

**Corrigido parcialmente no detector isolado.** A presença do mesmo identificador em uma biblioteca fazia o detector descartá-lo mesmo quando o consumidor lia uma propriedade homônima da entrega. A supressão agora exige ocorrências com aparência de chaves literais e preserva leituras e desestruturações observadas. `test/contrato-e261.test.mjs` cobre opção isolada, leitura por propriedade e desestruturação. A análise continua heurística, pode ter falsos positivos ou negativos e não substitui análise de fluxo de dados nem integração ao plano.

## HC-107 — título de microtask não participava da preservação

**Corrigido no componente isolado.** O título enviado ao especialista podia mudar sem alterar o hash das partes relevantes, preservando trabalho feito para outro objetivo. O título da própria microtask e os títulos das demais tarefas vistos pelo projetista entram agora na comparação. `test/preservacao-core.test.mjs` cobre a mudança e a exceção E-239 para comandos de critérios. A comparação e a retomada no ciclo integrado continuam pendentes.

## HC-108 — classe de correção construída como gravidade média

**Corrigido na extração de achados.** Achados de classes de correção com veredito `CONDITIONAL` eram registrados com gravidade média, embora essas classes exijam tratamento de correção. As novas extrações usam gravidade alta e conservam o veredito original; prompts das lentes e do gate distinguem lacuna de teste de defeito de comportamento. `test/revisao-core.test.mjs` cobre os casos. Listas pré-existentes recebidas por `achadosDaRodada` também marcam inconsistências e não descartam classe de correção como observação. A procedência de decisões humanas, consumidores que ignorem essa função e a revisão de PR e o gate completos continuam pendentes.

## HC-109 — âncora de revisão sem validação local

**Corrigido parcialmente.** A skill não disponibilizava verificação local da posição de um achado. `ancoras.mjs` compara o head informado, o trecho do lado novo de um diff completo e o conteúdo informado para a linha; `test/ancoras-pr.test.mjs` usa commits Git reais e cobre divergências e truncamento. O auxiliar ainda não obtém nem autentica dados do PR, não confirma o head remoto e não está integrado à rodada ou publicação. Essas etapas continuam necessárias antes de considerar a revisão de PR completa.

## HC-110 — critérios históricos ausentes das lentes do núcleo

**Corrigido no despacho de lentes do núcleo.** As referências de critérios e arquitetura de dados da origem não estavam disponíveis, e os pedidos não incluíam suas seções. As referências foram adaptadas para Codex; cada lente recebe sua seção, e dados também recebe a orientação de arquitetura. `test/revisao-core.test.mjs` verifica a seleção e ausência de mistura entre lentes. A rodada de revisão de PR, a seleção completa de lentes e sua integração ao ciclo permanecem pendentes.

## HC-111 — envio interrompido do pedido podia ser tratado como sucesso

**Corrigido no adaptador Codex.** O erro na entrada padrão era ignorado e um processo que fechasse a entrada antes de receber um pedido grande ainda podia produzir eventos que seriam aceitos. O adaptador exige a conclusão da escrita e recusa erro na entrada. `test/codex.test.mjs` verifica pedido de mais de um milhão de bytes por hash, ausência do pedido nos argumentos e recusa quando a entrada é fechada antecipadamente. A conclusão da escrita significa que o sistema aceitou os bytes; não comprova por si só que o provedor os interpretou. A rodada de PR ainda não está integrada.

## HC-112 — fallback de diff da revisão de PR ausente

**Corrigido parcialmente.** Quando o serviço de PR não fornece diff ou arquivos, o port não tinha alternativa para produzir a triagem. `diff-git.mjs` calcula merge-base e diff com detecção de renomeação a partir de commits identificados, rejeita numstat truncado e fornece triagem pesada em falha. `test/review-diff-git.test.mjs` cobre renomeações e alterações em repositório Git real, head divergente e limite excedido. O chamador ainda precisa buscar objetos e validar o head remoto; a API e a rodada de PR não estão integradas ao auxiliar.

## HC-113 — análise de testes em pilhas ausente e evidência de CI insuficiente

**Corrigido parcialmente.** A análise histórica de import e cobertura foi portada. A leitura fica presa ao commit confirmado, a ordem da pilha não depende da ordem numérica dos PRs e CI verde só conta como abrangência da suíte com evidência explícita para o mesmo head. `test/review-pilha.test.mjs` exercita Git real, alteração de ref, import entre PRs e CI. O analisador de imports é heurístico, não um parser completo; ainda faltam validação extensiva, integração da rodada e prova independente da abrangência de CI. Não utilizar a análise isolada para dispensar revisão de testes automaticamente.

## HC-114 — import em texto literal pode simular cobertura

**Corrigido para literais, comentários e imports de tipo.** A análise herdada identificava como import uma sequência dentro de uma string, por exemplo `const x = "import './a'"`. A extração agora usa árvore sintática Babel e trata código inválido como inconclusivo; `test/review-pilha.test.mjs` cobre literais, regex, tipos, mocks e a skill instalada. A resolução e a execução dos imports ainda não são comprovadas, inclusive por sombreamento de `require`; por isso import continua sem dispensar automaticamente a lente de testes.

## HC-115 — ordem e remoção de testes distorciam cobertura da pilha

**Corrigido nas análises isoladas.** A análise de imports comparava números de PR para decidir ordem e podia usar um teste removido como evidência por nome ou pasta. A triagem por nome também aceitava testes removidos. As funções usam a ordem recebida da pilha, rejeitam PRs repetidos e desconsideram remoções; a prova por nome na análise exige leitura do teste no head. `test/review-pilha.test.mjs` cobre ordem decrescente, remoção e modo cheio. A ancestralidade e a rodada de PR continuam exigindo integração.

## HC-116 — configuração local removia instruções AGENTS do payload

**Corrigido no seletor isolado.** Um contrato local com `herdar: false`, ou uma configuração instalada sem a regra genérica, podia omitir `AGENTS.md` do pedido ao especialista. O seletor inclui as instruções Codex aplicáveis antes das regras configuráveis, independentemente da herança. `test/perfil-core.test.mjs` cobre a configuração local e as regras em diretórios. Limite de payload e integração com o ciclo completo ainda exigem verificação.

## HC-117 — teto podia cortar instruções obrigatórias do Codex

**Corrigido no seletor isolado.** Mesmo priorizadas, instruções `AGENTS.md` podiam ser cortadas ou omitidas ao atingir o limite de caracteres. Agora o seletor recusa a montagem quando uma instrução obrigatória não cabe, e um bloco que cabe exatamente não é marcado como truncado. `test/perfil-core.test.mjs` cobre a recusa e o limite exato. O ciclo completo ainda precisa propagar essa recusa e a carga de instruções precisa ser verificada na integração.

## HC-118 — perfil podia selecionar diretório fora do repositório

**Corrigido na seleção isolada.** Áreas e diretórios configurados podiam atravessar a raiz ou passar por um link simbólico externo ao detectar perfis e resolver critérios; wrappers relativos também podiam apontar para fora. A validação verifica o caminho e os componentes existentes antes da seleção. `test/perfil-core.test.mjs` cobre travessia, caminho absoluto, link e wrapper. A verificação não impede troca concorrente de links após a checagem, nem substitui o isolamento no executor.

## HC-119 — especialista definido só no repositório herdava escrita

**Corrigido no seletor isolado.** A proteção da E-054 removia permissões declaradas pelo elenco local, mas um identificador ausente do elenco do motor ficava sem escopo e depois recebia o padrão `escreve`. Especialistas exclusivamente locais ficam agora em `read-only`, com aviso; escrita exige especialista do elenco confiável do motor. `test/despacho-core.test.mjs` cobre escopo explicitamente escritor e ausente. O ciclo completo e os controles de ferramentas continuam pendentes.

## HC-120 — JSONC de revisão alterava strings e aceitava comentário incompleto

**Corrigido nos leitores isolados.** O leitor da skill removia vírgulas dentro de strings, alterando caminhos; o leitor do núcleo podia aceitar comentário de bloco sem fechamento ou unir tokens ao remover comentários. Ambos preservam strings e recusam os exemplos inválidos. `test/review-pilha.test.mjs` cobre aliases, URLs, vírgulas, comentários incompletos e tokens separados. A integração da análise ao ciclo continua pendente.

## HC-121 — limite de tempo fixo ignorava esforço do especialista

**Corrigido no adaptador.** Todos os despachos usavam quinze minutos, mesmo com esforço alto. O limite agora segue os fatores históricos para `high` e `xhigh`; pedido explícito e configuração prevalecem, com validação para evitar estouro do temporizador. `test/codex.test.mjs` cobre prioridades e valores inválidos. Retomada de trabalho parcial após timeout e medições de desempenho Codex continuam pendentes.

## HC-122 — diff ausente lançava exceção na validação de âncora

**Corrigido no auxiliar isolado.** `validarAncora` propagava uma exceção quando recebia diff ausente ou de tipo inválido. Agora retorna recusa explícita. `test/ancoras-pr.test.mjs` também verifica a leitura do arquivo diretamente do commit quando a árvore local diverge. A origem e a atualidade dos dados remotos ainda precisam ser confirmadas pela rodada integrada.

## HC-123 — lente de microtask não propagava tempo nem contenção solicitados

**Corrigido no despacho isolado.** A lente descartava `timeoutMs` e `conterDescendentes` antes de chamar o adaptador, usando o limite padrão mesmo quando o chamador solicitava outro. O despacho agora encaminha ambos; `test/lente-core.test.mjs` verifica com processo simulado que o timeout solicitado interrompe a lente. A contenção específica e a integração ao laço continuam exigindo verificação no fluxo completo.


## HC-124 — aliases incompletos podiam liberar tarefas dependentes em paralelo

**Corrigido na análise isolada.** A leitura descartava erros de configuração, parava no primeiro arquivo com aliases e considerava apenas o primeiro destino encontrado. Isso podia ocultar um import entre microtasks. Agora reúne as configurações reconhecidas, considera todos os destinos existentes ou previstos e impede declarar independência quando a configuração é inválida ou usa herança ou referências ainda não resolvidas. `test/independencia-alias.test.mjs` cobre esses casos. A resolução de configurações herdadas, arquivos de configuração adicionais e a integração ao ciclo permanecem pendentes; a ausência de configuração reconhecida não comprova ausência de aliases definidos por outras ferramentas.


## HC-125 — aliases de subprojetos e destinos alternativos ausentes no grafo

**Corrigido nas análises isoladas.** A prova de independência examinava somente configurações na raiz e podia ignorar aliases em pastas ancestrais dos arquivos. O grafo da revisão registrava apenas o primeiro destino possível e ignorava erros de leitura de configuração. A análise agora reúne aliases das pastas ancestrais e recusa prova diante de configurações inconclusivas; o grafo inclui destinos possíveis e devolve avisos para configuração ou arquivo ilegível. `test/independencia-alias.test.mjs` cobre ambos. Herança e ferramentas de configuração alternativas ainda não são resolvidas, e o ciclo integrado precisa consumir os avisos do grafo antes de atribuir cobertura.


## HC-126 — arquivo previsto ausente era tratado como sem imports

**Corrigido na prova isolada.** Um arquivo ainda não criado retornava lista vazia de imports e podia levar a declarar independência sem conhecer seu conteúdo. Agora a leitura retorna estado desconhecido e a decisão mantém as microtasks em série; quando outro arquivo comprova um import cruzado, esse motivo específico tem prioridade no diagnóstico. `test/independencia-alias.test.mjs` cobre arquivo previsto ausente. A análise é estática, não prova imports que serão introduzidos depois da leitura, e o ciclo integrado precisa revalidar as condições antes de despachar.


## HC-127 — leitor de imports podia ignorar dependência sintaticamente válida

**Corrigido para JS/TS na análise isolada.** O leitor por expressão regular não reconhecia certas declarações válidas sem espaços, reexportações e imports dinâmicos não literais. A leitura de arquivos JS/TS agora usa árvore sintática, inclui importações de tipo e reexportações e considera inconclusivos sintaxe inválida e alvos dinâmicos não literais. `test/independencia-alias.test.mjs` cobre essas formas e falsos imports em comentários. Arquivos Vue, Svelte e Astro ainda usam o leitor textual anterior; aliases externos, dependências indiretas e alterações posteriores à leitura continuam exigindo análise e integração ao ciclo.


## HC-128 — instalação com origem incompleta podia copiar só parte das skills

**Corrigido para arquivos de entrada ausentes.** O instalador verificava colisões no destino, mas não verificava se todas as skills de origem estavam disponíveis antes de começar a copiar. Agora recusa uma `SKILL.md` ausente ou ilegível antes de alterar o destino. `test/instalacao-core.test.mjs` cobre essa situação e o caminho com espaços. As cópias são preparadas antes da publicação e uma trava impede duas instâncias cooperativas do instalador; testes cobrem falha de cópia e trava ocupada. A publicação de cinco diretórios não é uma transação única: falhas ou processos externos concorrentes durante essa etapa podem deixar instalação parcial. O instalador requer `mv -T` dos utilitários GNU; interrupção abrupta pode deixar trava para inspeção. O README agora indica `npm test`, que usa o isolamento da suíte, em vez de executar os arquivos diretamente.


## HC-129 — resumo omitia achados adicionais sem indicação

**Corrigido no formatador isolado.** Ao receber mais de oito achados, a saída curta mostrava apenas os primeiros e não informava que havia outros. O resumo agora informa quantos não foram exibidos. `test/review-pr-core.test.mjs` cobre saída curta e longa. O registro completo dos achados e seu caminho de detalhe ainda dependem do gate e da CLI integrados.


## HC-130 — CI não consegue acessar anonimamente a origem histórica

**Contornado com transparência; validação cruzada automática pendente de credencial.** O runner do GitHub recusou o clone anônimo do hii-claude com pedido de autenticação. O CI registra explicitamente a auditoria como não executada quando `HII_CLAUDE_READ_TOKEN` não está configurado; com credencial de leitura válida, consulta o commit fixado e executa os verificadores e testes selecionados. A prova local com clone autenticado passou. A ausência da credencial não deve ser interpretada como testes históricos aprovados no GitHub.


## HC-131 — aprovação anterior do gate pode ocultar rodada posterior

**Protegido na política isolada; integração pendente.** A função homônima da origem procura a última rodada que liberou, mesmo se houver rodada posterior de correção. A política Codex exige que a última rodada seja `seguir` e corresponda ao fingerprint atual. Também recusa limites inválidos e aplica teto absoluto de voltas mesmo sem contador de progresso. `test/politica-laco.test.mjs` cobre esses casos. O laço e as transições que alimentam o histórico ainda não foram portados; não há proteção integrada até o executor usar essa política.


## HC-132 — base manual podia expor nota e prometer ingestão inexistente

**Corrigido para novas bases e relatório.** O arquivo JSONL era criado com a permissão padrão do processo e o relatório dizia que o gate preencheria a base automaticamente, embora esse fluxo não esteja integrado ao Codex. Novos arquivos são criados com modo restrito e o relatório declara a ausência da integração. `test/base-cli.test.mjs` verifica isolamento entre repositórios e permissão de arquivo novo. Arquivos existentes não têm permissões alteradas automaticamente; ingestão de gate e montagem de payload continuam pendentes.


## HC-133 — registro JSON válido malformado interrompia a base

**Corrigido no leitor isolado e na CLI de base.** A leitura ignorava JSON inválido, mas aceitava `null`, listas ou achados com campos de tipo incorreto, que depois podiam lançar exceção no relatório. O leitor ignora esses registros e preserva os registros válidos. `test/base-cli.test.mjs` cobre linhas inválidas e registros malformados; sete casos originais da base também passaram no seletor. O relatório da CLI agora informa a quantidade de registros ignorados. O payload isolado informa registros ignorados e formatos de configuração não lidos; o consumidor integrado precisa preservar os avisos. Concorrência de escrita, cobertura completa de YAML e ingestão pelo gate ainda precisam de análise.


## HC-134 — payload podia omitir corrupção e regras de formato não lido

**Corrigido nos casos detectados pelo montador isolado.** O payload podia ficar vazio mesmo quando a base tinha registros inválidos ou uma chave conhecida da configuração usava formato inline que o leitor não interpreta. Agora inclui aviso textual e estruturado nesses casos, sem contá-lo como regra citada. `test/base-cli.test.mjs` cobre os dois sinais juntos. O leitor de YAML continua deliberadamente limitado; outros formatos parcialmente interpretados exigem análise, e o ciclo precisa propagar os avisos.


## HC-135 — objeto de base podia perder avisos no prompt do especialista

**Corrigido na montagem isolada.** O montador aceitava `base` como texto; ao receber o objeto retornado por `baseParaOPayload`, interpolava `[object Object]` e perdia regras e avisos. Agora aceita o objeto estruturado, inclui texto e avisos, e recusa formatos inválidos. `test/base-cli.test.mjs` conecta o montador de base ao prompt; `test/harness-core.test.mjs` cobre validação. O fluxo de despacho ainda precisa chamar essa montagem e passar o resultado no ciclo integrado.


## HC-136 — nota podia ser perdida após linha incompleta na base

**Corrigido na gravação isolada.** Se uma gravação anterior fosse interrompida sem quebra de linha, a próxima nota era concatenada à linha inválida e desaparecia da leitura. Cada append agora começa com um separador, mantendo o novo registro independente; linhas vazias são ignoradas na leitura. `test/base-cli.test.mjs` cobre recuperação após linha truncada. Atomicidade em todos os sistemas de arquivos e concorrência entre processos continuam sem garantia integrada.


## HC-137 — aquisição removia trava incompleta ou trocada

**Corrigido na trava isolada.** Ao encontrar trava vazia ou ilegível, a aquisição anterior podia removê-la enquanto outro processo ainda a criava; a remoção de trava supostamente órfã também tinha janela de troca. Agora trava inválida, sem processo vivo ou que não seja arquivo regular é preservada e recusa a operação para inspeção. `test/estado-core.test.mjs` cobre arquivo vazio, PID sem processo, symlink e exclusão entre processos com liberação posterior. A recuperação automática de trava órfã e a integração do laço ainda precisam de desenho e testes; A trava inclui identidade aleatória do processo, evitando reconhecer uma trava antiga apenas pelo PID reutilizado. A substituição externa entre leitura e remoção ainda não é resolvida por essa checagem.


## HC-138 — leitura aceitava estado sem identidade ou versão válida

**Corrigido no leitor isolado.** Um JSON válido com versão ausente ou de tipo incorreto podia ser migrado como estado antigo; também não havia conferência do identificador, checkout ou status antes de entregar o objeto. O leitor agora recusa essas divergências e mantém a recusa específica para versão futura. `test/estado-core.test.mjs` cobre dados inválidos e migração de versão anterior. A validação estrutural completa das transições e a recuperação de estado corrompido continuam pendentes no ciclo.

## HC-139 — resumo confundia arquivos homônimos

O resumo reduzia caminhos ao nome do arquivo e eliminava ocorrências com o mesmo nome, confundindo arquivos de pastas distintas. A referência extraída agora mantém o caminho informado; o cabeçalho deixa de prometer IDs que não eram exibidos. `test/review-pr-core.test.mjs` cobre dois arquivos homônimos. A ligação do resumo ao gate permanece pendente.

## HC-140 — ausência de conferência integrada dos lotes do gate Codex

Não havia componente Codex que vinculasse respostas de lotes ao pedido e ao diff atual. `gate-codex.mjs` recusa rodada ou diff divergente, lotes inválidos, resultado falho e falta da passada do conjunto; valida vereditos e aplica cobertura na consolidação. Testado em `test/gate-codex.test.mjs`. A integração do despacho, captura confiável do diff, coleta da cobertura e persistência segue aberta; o componente não autentica a origem das respostas.

## HC-141 — classificação externa podia ocultar cobertura incompleta

O componente do gate aceitava uma lista vazia de produção não vista mesmo quando havia arquivo omitido, permitindo aprovação. O preparo de lotes deriva cobertura do patch reconhecido; qualquer arquivo não visto ou parcial impede aprovação, independentemente da classificação enviada. `test/gate-codex.test.mjs` reproduz a omissão; a coleta e a integração ao ciclo continuam pendentes.

## HC-142 — gate ainda não capturava uma árvore Git verificável

O preparo de lotes dependia de diff fornecido pelo chamador, sem método próprio para obter nomes e patch da mesma árvore. `capturarDiffGate` exige base por objeto imutável, inclui arquivos novos em árvore temporária, lê os dois diffs da mesma árvore e recusa mudança durante a captura. Teste usa Git real, preserva o índice e verifica invalidação após edição. Despacho, recaptura obrigatória no fecho e persistência seguem pendentes.

## HC-143 — gate não despachava nem recapturava antes de aceitar resultado

O gate tinha captura e validação isoladas, sem executar o adaptador nem conferir novamente a árvore após o despacho. `executarGateCodex` usa o harness em modo de leitura, exige logs fora do checkout, executa os lotes e a passada do conjunto quando necessária, e recusa alteração de árvore. `test/gate-codex.test.mjs` usa Git real e processo Codex simulado. Falta integrar à CLI, persistir o resultado e validar execução real e contenção das ferramentas.

## HC-144 — cobertura calculada podia ser trocada antes da conferência

O preparo do gate retornava cobertura separada do plano, permitindo que uma lista vazia substituísse os arquivos omitidos. O plano gerado conserva uma cópia independente da cobertura e a conferência recusa divergência. O teste cobre troca e mutação da lista, além da execução com múltiplos lotes e conjunto. O plano deve ser protegido pelo futuro armazenamento do ciclo; a mudança não autentica dados controlados pelo chamador.

## HC-145 — gate Codex não era acessível pela CLI pública

A execução do gate só estava disponível como função. `hii gate --base <sha> --objetivo <texto>` executa revisão isolada com logs externos e informa árvore, cobertura, uso e veredito; retorna erro em veredito não aprovado, achado de correção ou cobertura incompleta, mesmo se o veredito vier marcado como aprovado. `test/gate-cli.test.mjs` usa Git real e Codex simulado. A saída não equivale a aval humano, evidência nem certificado; integração ao ciclo e validação real permanecem pendentes.

## HC-146 — gate aceitava critério desconhecido e podia trocar regras entre lotes

A validação genérica descartava critérios desconhecidos sem impedir o gate; além disso, o prompt relia a configuração para cada despacho. O gate agora rejeita qualquer critério não reconhecido e fixa o conteúdo dos critérios para todas as passadas da rodada. `test/gate-codex.test.mjs` reproduz a aceitação indevida de critério desconhecido. A validação real e integração ao ciclo permanecem pendentes.

## HC-147 — aprovação podia ocultar achado marcado no motivo

A consolidação removia colchetes de classes de uma resposta `APPROVED`, inclusive quando o motivo descrevia defeito. Antes de consolidar, o gate recusa uma aprovação que contenha marcador de achado reconhecido; menção explicitamente benigna continua aceita. `test/gate-codex.test.mjs` cobre ambos os casos. A detecção é lexical e não substitui revisão semântica.

## HC-148 — resposta malformada ou achado após o resumo podia passar

A validação genérica convertia valores para texto e cortava o motivo antes da inspeção do gate. Isso podia aceitar JSON fora do esquema ou ocultar marcador de correção após 240 caracteres. O gate agora confere tipos e campos do esquema e preserva o motivo completo para inspeção e consolidação. Casos de formato inválido, aprovação contraditória e resposta condicional longa estão em `test/gate-codex.test.mjs`.

## HC-149 — relatório do gate perdia modelo, sessão e tempo de despacho

O ensaio real mostrou tokens no resultado, mas o gate descartava identificação da sessão, modelo solicitado, duração e metadados fornecidos pelo adaptador, inviabilizando conciliação dos despachos. O relatório agora os preserva e agrega o equivalente de API apenas quando cada sessão e tarifa são conhecidas. `test/gate-cli.test.mjs` verifica cálculo com Codex simulado e modelo explícito. O total exclui a sessão condutora e não é cobrança da assinatura; modelo padrão não informado continua desconhecido.

## HC-150 — falha de despacho não informava o log de diagnóstico

Em ensaio real com `HII_CODEX_MODEL=gpt-6.2-sol`, o Codex recusou o modelo para a conta ChatGPT. A CLI mostrou a falha, mas descartou o caminho do log já gravado. Agora a exceção preserva e informa esse caminho quando ele existe. A compatibilidade de um modelo depende da conta; não presumir que o modelo selecionado está disponível nem atribuir custo de uma chamada recusada.

## HC-151 — assinatura não vinculava checkout e base do gate Codex

A chave existente assinava execução e fingerprint, mas não havia componente Codex para vincular base e checkout nem recapturar a árvore depois da assinatura. `aval-codex.mjs` fornece esse vínculo e recusa mudança de árvore; `test/aval-codex.test.mjs` cobre assinatura e alteração. É mecanismo opcional isolado: depende de chave confiável, não prova identidade humana ou controle do terminal e ainda não integra o ciclo.

## HC-152 — gate não era registrado no estado de execução

O gate isolado não se vinculava ao plano salvo nem à execução. `gate-execucao.mjs` executa sobre estado `EXECUTED`, exige base por objeto Git e hash do plano, usa trava, recusa mudança de estado ou árvore e persiste a revisão com dados de despacho. A consulta de vigência confere novamente plano, base, decisão, cobertura e árvore. `test/gate-execucao.test.mjs` cobre persistência e invalidação. A função não muda fase nem substitui aval ou certificado; CLI e laço ainda não a usam, e o estado local não autentica autoria.

## HC-153 — gate persistido não era acessível pela CLI

A integração com o estado só era acessível por função. A CLI aceita `gate --execucao <id>` para executar e registrar em estado existente e `gate --verificar <id>` para revalidar sua vigência. `test/gate-cli.test.mjs` usa Git real e Codex simulado e confirma invalidação após edição. A abertura e o laço completos permanecem ausentes; o comando não é certificado nem aval humano.

## HC-154 — revisão persistida sobrevivia a mudança de critérios

O registro conferia plano e árvore, mas não a versão efetiva das regras do gate. Agora a revisão guarda uma impressão dos critérios usados e perde vigência se eles mudarem. `test/gate-execucao.test.mjs` altera o conteúdo de um critério e verifica invalidação. Essa impressão não autentica arquivos ou estado sob controle do mesmo usuário.

## HC-155 — CLI não abria execução com base fixa

Não havia abertura pública de execução. `abrir-codex.mjs` cria estado externo e aceita commit ancestral, árvore do índice ou merge-base fixado; recusa base não resolvida e detecta mudança de HEAD ou índice durante a abertura. `test/abrir-codex.test.mjs` cobre preservação do índice, armazenamento fora do checkout e CLI. Avisos, detecção de fases anteriores, planejamento e execução da origem ainda não estão integrados.

## HC-156 — gate sobre índice não invalidava commit posterior

A abertura sobre o índice guardava o HEAD, mas o gate persistido não o verificava. O gate agora recusa revisão e vigência quando o HEAD diverge da abertura, inclusive se a árvore do trabalho permanece igual. `test/gate-execucao.test.mjs` usa commit vazio em repositório temporário para reproduzir o caso histórico E-042. Certificação e laço continuam pendentes.

## HC-157 — abertura não avisava sobre ramo base ou pilha de commits

A primeira abertura Codex fixava a base sem informar que o checkout estava no ramo base ou que o diff incluía commits de um ramo local intermediário. A abertura agora registra e apresenta esses avisos, com teste Git real em `test/abrir-codex.test.mjs`. A detecção é consultiva: o bloqueio da execução no ramo base e o ciclo de despacho ainda não estão integrados.

## HC-158 — abertura não detectava fases anteriores na base

A abertura não informava quando o índice já continha alterações ou quando uma base de pilha não estava integrada ao remoto. A detecção registra o motivo e sinaliza garantias anteriores; falta de remoto ou falha de verificação é tratada como indeterminada e conservadora. `test/abrir-codex.test.mjs` cobre índice alterado e ausência de remoto. A exigência das garantias no planejamento integrado ainda falta.

## HC-159 — execução aberta não registrava rascunho com garantias da base

A execução aberta não tinha caminho para validar ou registrar plano. `rascunho` valida identidade, contrato e tabelas, registra hash sob trava e apresenta pendências, incluindo garantias de fases anteriores. `test/plano-codex.test.mjs` verifica CLI, identidade e estado `READY`. É rascunho: aprovação, conferência de fontes, ligação ao despacho e revisão do plano continuam pendentes.

## HC-160 — rascunho não verificava garantias na árvore-base

O rascunho aceitava como preenchida uma garantia com arquivo de teste sem verificar sua presença na base. A análise agora lê blobs regulares da árvore Git fixada e confirma o título do teste; alterações apenas no trabalho não servem como prova da base. Fontes de arquivo das decisões são examinadas apenas dentro do checkout, e autoria não comprovada permanece pendente. `test/plano-codex.test.mjs` cobre teste apenas no trabalho e symlink externo. A aprovação e o fluxo de execução ainda faltam.

## HC-161 — rascunho não conferia especialista ou escopo efetivo

O rascunho aceitava especialista inexistente e tratava uma microtask sem `escopo` como escritora mesmo quando seu especialista era somente leitura. A análise agora consulta o elenco efetivo, sinaliza IDs desconhecidos ou duplicados, escopo inválido e tentativa de escrita com especialista read-only, e registra impressão do elenco. `test/plano-codex.test.mjs` cobre os casos. O elenco precisa ser revalidado ao aprovar e despachar; as permissões do processo Codex ainda exigem integração.

## HC-162 — rascunho não podia ser promovido com assinatura vinculada

Não havia caminho de promoção do rascunho ao estado do plano. A função opcional `aprovarRascunhoAssinado` exige hash, chave fixada na abertura e ausência de pendências; vincula assinatura à execução, base, árvore e elenco e recusa mudanças durante a operação. `test/plano-codex.test.mjs` cobre hash incorreto, ausência de TTY e alteração concorrente. Posse da chave não comprova identidade humana; autorização de gastos, despacho, revisão de plano e CLI continuam pendentes.

## HC-163 — promoção assinada não era acessível pela CLI

A promoção opcional por chave fixada e sua verificação estavam disponíveis somente por função. A CLI agora oferece `chave definir`, `plano --assinar <id> --hash <sha256>` e `plano --verificar <id>`; a definição e assinatura exigem TTY. Os testes cobrem recusa sem TTY e verificação pela CLI. Posse da chave não prova identidade humana, e isso não autoriza despacho, gastos ou certificação.

## HC-164 — não havia consulta verificável do rascunho pela CLI

O rascunho podia ser assinado pelo hash, mas a CLI não apresentava seu conteúdo e suas pendências reavaliadas. `rascunho --mostrar <id>` confere o hash do arquivo, reavalia o plano e sinaliza alteração do elenco. `test/plano-codex.test.mjs` cobre apresentação e recusa de arquivo adulterado. A consulta não prova identidade, aprovação ou validade permanente.

## HC-165 — despacho não preparava microtask a partir do plano vinculado

A execução assinada não tinha seleção verificável da próxima microtask. `prepararProximaMicrotask` verifica assinatura e elenco, pendências, dependências, checkpoint, ramo, árvore inicial e caminhos, e monta o pedido com contrato e base. `test/plano-codex.test.mjs` cobre seleção, troca de ramo e alteração da árvore. Ainda não executa, isola ou integra alterações; a seleção não comprova contenção técnica de ferramentas.

## HC-166 — microtask preparada não tinha despacho isolado

O motor só preparava o pedido. `despachar --execucao` agora executa especialista escritor em worktree temporário ancorado, confere arquivos alterados e salva patch como proposta sem aplicá-lo no checkout principal. O teste usa processo Codex simulado e recusa arquivo fora do conjunto. Integração, pré-checagens, microtasks read-only e recuperação de proposta ainda faltam; o worktree não comprova contenção completa de ferramentas ou rede.

## HC-167 — proposta isolada não registrava pré-checagem

O despacho gerava patch sem rodar os critérios alcançáveis do write set. Agora executa a pré-checagem no worktree temporário, registra comandos, resultados e estado, e recusa a proposta se a checagem alterar o patch. `test/plano-codex.test.mjs` cobre sucesso, falha e mutação. A pré-checagem não substitui evidência completa; uma proposta reprovada ou não executada ainda não pode ser considerada concluída.

## HC-168 — proposta isolada não podia ser integrada com recuperação

A proposta não tinha aplicação controlada. `integrar` exige assinatura vigente, ramo e árvore originais, hash íntegro e pré-checagem completa, grava intenção antes de aplicar e compara a árvore resultante. `recuperar` reconhece início ou resultado esperado; divergência é preservada para inspeção. `test/plano-codex.test.mjs` cobre reprovação, patch adulterado e interrupção simulada nos dois pontos. A aplicação não conclui a microtask nem substitui evidência ou revisão; concorrência externa e interrupções reais ainda requerem validação adicional.

## HC-169 — proposta aplicada não avançava o checkpoint

A microtask aplicada não tinha revisão nem fechamento. `revisar-microtask` despacha auditor read-only sobre o diff da microtask e registra decisão vinculada à árvore e aos critérios; `feito` exige revisão e pré-checagem aprovadas e revalida plano, ramo e árvore antes de avançar o checkpoint. O teste cobre lente bloqueada e aprovada com Codex simulado. Revisão reprovada não pode ser substituída por outra sem reparo, e alterações externas invalidam o próximo checkpoint. Prova do vermelho não está integrada e planos que a requerem são recusados; fases, evidência total e transição para EXECUTED continuam pendentes.

## HC-170 — revisão reprovada bloqueava sem caminho de reparo

Após reprovação da lente, o motor recusava outra revisão e não tinha reparador integrado. `despachar --reparo` agora usa o motivo da revisão vigente, mantém o write set e o teto de reparos, integra a proposta pelas mesmas guardas e revê o diff completo desde o início da microtask. A tentativa anterior é preservada como superada. `test/plano-codex.test.mjs` cobre reprovação, reparo, recuperação simulada e aprovação posterior; o laço automático e a prova do vermelho continuam pendentes.

## HC-171 — prova do vermelho aceitava ausência ou formato inválido de resultado

O juízo do vermelho podia retornar sucesso sem resultado para todos os comandos ou com um estado desconhecido. Ele agora exige pelo menos um comando, um resultado para cada comando e falha vermelha com exit code válido e sem timeout. `test/vermelho-core.test.mjs` cobre resultados vazios, inválidos e a falha válida. A prova foi ligada ao despacho e fechamento de testes no caso coberto por `test/plano-codex.test.mjs`; reabertura e revisão do plano permanecem pendentes.

## HC-172 — microtask de teste não podia provar o vermelho no ciclo

O despacho tratava testes que deveriam falhar como pré-checagem reprovada e o fechamento recusava todo plano com provador. Agora o provador executa a prova do vermelho no worktree isolado, vincula comandos e blobs à árvore e só fecha com prova e revisão válidas; o próximo escritor verifica que os blobs continuam iguais. `test/plano-codex.test.mjs` usa Node e Git reais para testar caso verde recusado e caso vermelho aceito com Codex simulado. Reabertura, provas isoladas de revisões e o fluxo completo da origem ainda não estão portados.

## HC-173 — fechamento não provava o verde dos testes anteriores

O escritor podia avançar o checkpoint após revisão e pré-checagem sem repetir a prova dos testes que falharam no Provar. O fechamento agora reconstrói e compara os mesmos comandos e blobs da prova vermelha, executa-os e exige resultado verde; rejeita zero testes ou execução inconclusiva. `test/plano-codex.test.mjs` cobre falha e sucesso com Node real e Codex simulado. Isso não substitui a evidência completa do plano.

## HC-174 — alteração da cadeia não invalidava assinatura do plano

A assinatura vinculava o elenco, mas não a cadeia que define o provador. O plano passa a vincular a impressão das fases; a verificação recusa alteração. Assinaturas criadas antes dessa proteção não contêm a impressão e não são aceitas como vigentes; como a revisão do plano ainda não existe, exigem nova execução e nova assinatura. O teste altera a cadeia e verifica invalidação.

## HC-175 — prova futura bloqueava implementação anterior

O fechamento exigia todas as microtasks do provador, inclusive as que dependiam da própria implementação. O rascunho agora exige que cada implementador tenha provador ancestral com critério compartilhado quando houver provador no plano; o fechamento considera apenas essas provas ancestrais e verifica seus testes em verde. O teste integrado reproduz o encadeamento teste → implementação → teste futuro e a rejeição de dependência ausente. Isso não comprova que os critérios ou testes sejam semanticamente suficientes.

## HC-176 — microtask de leitura aceita no plano não podia ser despachada

O despacho aceitava apenas escritores, bloqueando tarefas que dependiam de leitura. Leituras agora rodam em worktree temporário com perfil de leitura; alterações rastreáveis são recusadas e o resultado redigido é vinculado ao plano, checkpoint e tarefas dependentes. O teste usa Git real e processo Codex simulado, incluindo tentativa de escrita e adulteração do resultado. Isso não comprova contenção de rede ou ferramentas nem substitui a revisão da entrega.

## HC-177 — auditoria não conferia inventário completo contra o Git

O verificador sincronizava apenas as linhas de módulos e testes e poderia aceitar omissões de outros artefatos da origem. Agora confronta todos os caminhos da matriz com a árvore Git no commit fixado, rejeita duplicatas, caminhos ausentes ou extras e alterações versionadas na origem. Testes Python cobrem os casos; a verificação nominal não garante equivalência funcional nem valida decisões manuais de classificação.

## HC-178 — suíte principal não executava testes das ferramentas Python

`npm test` executava apenas arquivos Node, deixando fora os testes de inventário e das auditorias. O runner agora executa também os testes Python após os testes Node, em ambiente temporário e sem gerar bytecode, e propaga falhas ou ausência do Python 3.

## HC-179 — classificações históricas e de configuração podiam ficar incompletas ou obsoletas

O verificador agora exige exatamente uma linha de situação para cada entrada E da origem, normalizando números com zeros à esquerda. Uma comparação reproduzível identifica diferenças de campos nas quatro configurações JSON correspondentes sem copiar valores. Os testes cobrem linhas ausentes e duplicadas; classificação textual e igualdade estrutural não certificam equivalência ou uso no ciclo.

## HC-180 — rascunho novo omitiria tabela de requisitos implícitos

O validador herdado permitia plano antigo sem tabela, mas o rascunho Codex não diferenciava essa compatibilidade de plano novo e não apresentava o aviso. Agora a ausência da tabela em rascunho novo para tipos reconhecidos gera pendência que impede assinatura; uma tabela presente continua sujeita à validação das linhas implícitas. O teste usa um job CSV e confere a pendência de cancelamento. A execução e comprovação final dos requisitos permanecem pendentes.

## HC-181 — provador somente leitura ou critério sem teste autorizava plano impossível

A checagem das dependências aceitava o provador em modo de leitura ou um critério compartilhado sem comando de teste, embora nenhum dos dois produza a prova vermelha exigida no fechamento. O rascunho e o fechamento agora selecionam apenas provador escritor com critério de teste compartilhado. O teste integrado rejeita os dois planos antes da assinatura; a execução e o alcance efetivo dos comandos continuam verificados durante a prova.

## HC-182 — falha histórica de resumo foi reportada como aprovada

A verificação E-143 da origem falhava porque o resumo exibia o caminho completo no lugar do nome solicitado. Resumos anteriores ao usuário afirmaram incorretamente que todos os testes selecionados passavam: a captura do código de saída na chamada ao shell mascarou a falha. O resumo agora aceita o nome declarado quando corresponde a um único caminho, mantendo o caminho completo no texto; teste local cobre essa situação e a distinção de homônimos. O seletor é executado diretamente, conferindo seu código de saída, e o caso literal da origem passou.

## HC-183 — critério de testes podia aprovar sem nenhum teste executado

A coleta de evidência considerava apenas o código de saída e aprovava um executor de testes que informasse explicitamente zero testes com saída zero. A coleta agora usa o mesmo detector da prova vermelha e marca esse resultado como inconclusivo; um processo simulando executor reproduz o caso. O detector cobre mensagens reconhecidas, não prova que todo runner executou testes, e a evidência ainda não está integrada ao fecho do ciclo.

## HC-184 — relatório inconsistente podia parecer evidência vigente

A verificação de vigência confiava apenas em metadados e no campo `aprovado`, sem conferir os resultados ou o plano. Agora exige o plano, valida cada comando e resultado e rejeita divergência entre o campo agregado e os critérios obrigatórios; JSON inválido é recusado. Sem fornecer plano, a função retorna falso. Teste cobre relatório adulterado, critério reprovado, ausência de item e mudança da árvore. A verificação ainda não foi conectada ao fecho; o relatório local não é prova criptográfica contra alteração de estado por quem controla o processo.

## HC-185 — coleta de evidências não estava conectada ao checkpoint Codex

A execução concluía microtasks sem mecanismo integrado para rodar os critérios do plano. A CLI agora coleta critérios em worktree temporário após o último checkpoint e vincula o relatório ao plano assinado, à árvore e ao ramo. A consulta recusa relatório adulterado ou árvore alterada; o teste integrado usa comandos reais, inclusive mutação isolada. Não valida a tabela de requisitos, não isola rede nem ferramentas, não fecha fases nem emite certificado; dependências ignoradas podem não existir no worktree.

## HC-186 — coleta do checkpoint ignorava os requisitos do plano

O relatório podia ficar vigente mesmo com uma linha da tabela de requisitos sem evidência. A coleta confere critérios aprovados e, para títulos, apenas arquivos regulares da árvore alcançados por critério de teste reconhecido, sem filtro de nome; linhas sem prova ou limites de leitura impedem aprovação. Testes cobrem critério reprovado, título fora do alcance e filtro. A análise é conservadora e não garante que um teste descoberto executou todas as asserções ou prove semanticamente o requisito; revisão e certificação seguem pendentes.

## HC-187 — coleta não conferia testes das tabelas de corridas, garantias e contratos

A evidência do checkpoint poderia ficar aprovada sem os testes indicados nas tabelas históricas. A coleta agora exige os títulos em arquivos alcançados por critério de teste aprovado e, para garantia vinculada a arquivo, naquele arquivo específico. O teste cobre título ausente, fora do alcance e garantia apontada a outro arquivo. Relatórios anteriores não têm a nova conferência e precisam ser coletados novamente; a presença do título não demonstra a qualidade da asserção nem encerra fases.

## HC-188 — índice alterado podia forjar título conferido na evidência

A conferência usava o índice do worktree temporário após executar critérios, embora esses comandos pudessem alterar o índice sem mudar os arquivos. Agora lê apenas blobs da árvore imutável capturada no checkpoint e exige seu hash explícito; o teste confirma que um título inserido apenas no índice não prova requisito. Relatórios anteriores à correção não são considerados vigentes e devem ser coletados novamente.

## HC-189 — ciclo não mostrava fases e correspondências com microtasks

A conclusão das microtasks não demonstrava quais fases da cadeia eram aplicáveis ou se havia candidatas no plano. A CLI oferece diagnóstico calculado com base imutável, plano assinado, checkout e árvore vigentes; mostra correspondências por especialista ou papel e dispensas. O diagnóstico é informativo, respeita o modo de execução do ambiente e não afirma conclusão das fases, que ainda exige implementação e evidência própria. Testes cobrem fases Provar e Construir e rejeitam árvore alterada.

## HC-190 — suíte inteiramente ignorada podia aprovar evidência

O runner Node termina com sucesso quando todos os casos estão em `skip` ou `todo`, e a coleta aceitava esse resultado. A detecção agora reconhece o resumo completo TAP ou spec sem casos executados, tanto na evidência quanto na prova vermelha. Um teste executa Node com caso ignorado; cenários com falha continuam classificados como falha. Outros formatos e saída silenciosa ainda não permitem concluir automaticamente quantos casos foram executados. Relatórios anteriores precisam ser coletados novamente.

## HC-191 — gate persistido não podia ser chamado pelo ciclo Codex atual

O gate exigia `EXECUTED`, mas o despacho Codex permanece em `EXECUTING` enquanto o fechamento das fases não é implementado. Agora pode registrar revisão preliminar após todas as microtasks e evidência aprovada, com vínculo ao hash do relatório; mudança de árvore, nova evidência ou alteração do plano invalida sua vigência. O teste integrado usa processo Codex simulado e verifica ausência de evidência, aprovação e invalidação. A revisão não muda o status, não substitui o gate final nem certifica a entrega.

## HC-192 — garantias da base não rodavam antes da construção

O Provar conferia o vermelho dos testes novos, mas não executava os testes existentes apontados nas garantias da base antes de o escritor atuar. A proposta agora executa esses testes separadamente, exige verde quando há comando restrito alcançável e registra arquivos, blobs e comandos; o fechamento revalida os registros. O teste integrado cobre garantia reprovada, aprovação e registro adulterado. Comandos sem restrição verificável são recusados nesta etapa; reabertura e equivalência de todos os cenários históricos continuam pendentes.

## HC-193 — vermelho por import não era informado ao revisor

O motor registrava a causa do vermelho, mas a lente de microtask e o gate não recebiam o alerta da melhoria histórica E-084. Os pedidos agora incluem aviso quando qualquer comando falhou só por importação, ou quando registro antigo não informa a classificação; o alerta fica vinculado ao registro de revisão. Testes capturam o prompt de cada lote e da passada de conjunto e verificam invalidação ao alterar o registro. O aviso não prova que o teste cubra o comportamento; diário e certificado finais seguem pendentes.

## HC-194 — formatação dos testes invalidava o verde ou podia ocultar semântica

A implementação exigia blobs idênticos após o vermelho, diferindo da melhoria E-089. A normalização textual herdada também podia apagar espaços relevantes entre tokens ou após `return`. Agora o fechamento aceita apenas diferenças cuja árvore sintática JS/TS, incluindo comentários, permaneça igual; outros formatos ou arquivos que não puderem ser analisados são recusados. O verde é reexecutado e o registro informa os dois blobs. Testes cobrem formatação, mudança de comportamento, expressão regular e comentário. O refazer do vermelho e suporte seguro a outras linguagens seguem pendentes.

## HC-195 — evidência final não repetia os testes que provaram vermelho

O fechamento do escritor rodava o verde, mas uma microtask posterior poderia quebrá-lo antes da coleta final. A evidência agora reconstrói e compara os comandos do vermelho, confere blobs ou formatação JS/TS equivalente e os executa novamente no worktree do checkpoint; falha ou teste alterado impede aprovação. O teste usa Node e Git reais e cobre regressão após verde, teste adulterado e prova ausente. Relatórios anteriores precisam ser recolhidos. Execução de comando e título continuam sem comprovar a qualidade semântica das asserções; fases e certificado seguem pendentes.

## HC-196 — alteração semântica do teste não podia refazer o vermelho

Uma proposta que alterava um teste após a prova vermelha ficava bloqueada sem caminho de revalidar a prova. A CLI agora refaz a prova em worktree descartável formado pela árvore anterior à implementação e os blobs atuais dos testes do provador, verifica as garantias não alteradas e exige nova revisão. O teste integrado demonstra que o código da proposta não entra na prova, recusa teste vazio que passa na base, rejeita árvore alterada e não elimina revisão reprovada. Dependências não versionadas podem estar ausentes e tornar a prova inconclusiva; não há isolamento de rede nem ferramentas. Revisão do plano e ciclo completo continuam pendentes.

## HC-197 — teste ignorado em suíte parcialmente verde podia provar requisito

Um runner podia passar outros casos, informar um teste ignorado e ter o título ignorado reconhecido como prova. A coleta e as provas vermelha/verde agora tratam saídas reconhecidas com qualquer `skip` ou `todo` como inconclusivas; a verificação por título também exclui esses critérios. Testes executam Node real com um caso ativo e outro ignorado. A detecção depende do formato informado pelo runner e não garante reconhecimento de todas as saídas; relatórios anteriores devem ser coletados novamente.

## HC-198 — teste de garantia podia ser enfraquecido mantendo o título

A garantia da base era identificada pelo título, permitindo alterar a asserção e conservar o nome. O Provar, o fechamento de cada microtask e a evidência final agora comparam o arquivo regular e o modo com a árvore base; mudança de conteúdo é recusada, exceto formatação JS/TS sintaticamente equivalente. O teste reproduz a remoção da asserção mantendo o título e cobre modo e arquivo ausente. Relatórios anteriores devem ser recolhidos. Essa guarda conservadora exige revisão do plano quando a própria garantia precisa mudar; autorização e revisão de plano seguem pendentes.

## HC-199 — plano podia omitir validadores obrigatórios do perfil

**Mitigado na coleta Codex.** O rascunho alerta sobre verificadores obrigatórios derivados dos arquivos previstos; a assinatura exige que a derivação permaneça igual durante a confirmação. A coleta usa o diff real e bloqueia aprovação se faltar comando obrigatório. Alterações de configuração eram bloqueadas nessa versão; veja a política posterior em HC-208. Testes usam Git real e execução Codex simulada. A comparação posterior dos perfis e o tratamento de alterações declaradas constam em HC-201 e HC-208. A lista de configurações não é exaustiva; perfil manual não prova que não existam outros validadores. Dependências ausentes no worktree podem impedir a detecção ou execução. Os alertas derivados não integram a assinatura criptográfica do plano; sua estabilidade é conferida durante a confirmação. Relatórios anteriores à versão 7 exigem nova coleta.

## HC-200 — descoberta de validadores podia ler configurações externas

**Corrigido na leitura de perfil.** `.motor/perfil.json`, `package.json` e `.codefox.yaml` eram seguidos por links simbólicos para fora do repositório; um manifesto quebrado podia ainda ser tratado como ausente. A resolução agora recusa caminhos externos ou quebrados antes de ler as configurações, inclusive no limite de arquivos e no leitor direto Codefox. `test/perfil-core.test.mjs` cobre os casos de links externos e quebrados. A proteção não isola a execução dos comandos nem substitui a comparação dos perfis da base e da árvore final, que continua pendente (HC-199).

## HC-201 — mudanças de configuração não mostravam validadores da base

**Mitigado para diagnóstico.** Quando o diff altera configuração reconhecida, a derivação consulta também a base imutável em worktree temporário, registra o perfil e as ferramentas obrigatórias anteriores e remove o worktree mesmo em caso de erro. `test/tools-obrigatorias-codex.test.mjs` cobre mudança de perfil, falta de ferramenta e limpeza. A política posterior permite alterações declaradas sob condições estritas (HC-208); comandos iguais não provam que scripts ou dependências tenham a mesma semântica. Perfis com wrappers ou dependências não versionadas podem ser inconclusivos no worktree. Relatórios anteriores à versão 8 precisam ser coletados novamente.

## HC-202 — manifesto aninhado não entrava na derivação do diff

**Corrigido para áreas ancestrais do perfil selecionado.** A derivação considerava só o primeiro segmento do arquivo e podia omitir scripts obrigatórios de `apps/web/package.json` quando o diff atingia `apps/web/src/a.js`. Agora todos os diretórios ancestrais são consultados e caminhos inválidos são recusados; `test/tools-obrigatorias-codex.test.mjs` cobre pacote raiz e pacote aninhado. A seleção ainda escolhe um único perfil e não garante cobertura de múltiplas linguagens no mesmo monorepositório. Relatórios anteriores à versão 9 exigem nova coleta.

## HC-203 — seleção única podia omitir validadores em monorepositório poliglota

**Corrigido para projetos reconhecidos do diff.** A derivação automática examina os diretórios ancestrais e agrega os critérios dos perfis reconhecidos em cada projeto; scripts Node continuam agrupados por pacote. Substituição por ID repetido não dispensa múltiplos validadores. Testes cobrem Node e Go e dois projetos com IDs iguais; não provam cobertura de linguagens ou convenções ausentes do catálogo. `.motor/perfil.json` explícito e Codefox continuam tratados como perfil global. Alterações em configurações reconhecidas eram bloqueadas nessa versão; veja a política posterior em HC-208. Relatórios anteriores à versão 10 exigem nova coleta.

## HC-204 — tokens válidos desapareciam quando a tarifa era desconhecida

**Corrigido no leitor estruturado.** A leitura não expunha totais de tokens quando a tarifa ou faixa de preço não era reconhecida, impedindo medir uso independentemente do custo. `usoPorModelo` agora agrega contagens em inteiros exatos serializados como strings, deduplica respostas e fica nulo se houver conflito ou dados incompletos. O custo continua desconhecido sem tarifa apropriada; `registrosValidos` mantém sua semântica anterior, que também exige preço. `test/sessoes-codex.test.mjs` cobre tarifa ausente, conflito e soma além do inteiro seguro. Isso não seleciona sessões nem contabiliza filhos automaticamente.

## HC-205 — medição aceitava arquivo sem conferir checkout

**Mitigado por seleção explícita.** `medirSessaoCodexArquivo` exige arquivo regular, ID e checkout informados, verifica um único metadado correspondente e rejeita JSON inválido ou arquivo modificado durante a leitura. O link no próprio arquivo é recusado; caminhos ancestrais e metadados não autenticam o autor, e a checagem compara caminhos reais disponíveis no mesmo ambiente. `test/sessoes-codex.test.mjs` cobre identidade, checkout, link, duplicação e JSON truncado. Descoberta automática, associação ao estado e aos filhos, leitura de sessão ativa e compatibilidade entre caminhos Windows/WSL continuam pendentes.

## HC-206 — seleção de sessão dependia de caminho conhecido

**Mitigado para uma raiz informada.** `medirSessaoDescoberta` procura UUID exato nos nomes de arquivos `rollout-*.jsonl`, inclui o formato com dois identificadores observado nesta instalação e exige um único candidato, antes de conferir metadados e checkout pelo leitor HC-205. Busca com links, limite excedido ou candidatos duplicados falha sem escolher pelo arquivo mais recente. O teste usa árvores temporárias e não comprova integração com o ciclo. Uma tentativa de validação em 30 sessões locais antigas não encontrou checkout resolvível no ambiente atual; isso não prova compatibilidade Windows/WSL, que segue pendente. A busca é limitada à raiz fornecida, não autentica autoria nem associa sessões de filhos.

## HC-207 — comparação de perfil rejeitava base aberta a partir do índice

**Corrigido no diagnóstico.** Uma execução aberta com `:indice` guarda uma árvore Git, mas a leitura de perfil anterior exigia commit quando havia configuração alterada. Agora o motor cria um commit temporário sem referência para ancorar a árvore exata no worktree, sem alterar HEAD ou índice. `test/tools-obrigatorias-codex.test.mjs` compara o resultado com o de uma base commit e verifica limpeza inclusive em erro. A comparação é diagnóstica; para a política posterior de alterações declaradas, veja HC-208.

## HC-208 — alterações de configuração eram sempre bloqueadas na coleta

**Corrigido para alterações declaradas.** O plano assinado pode justificar cada arquivo em `alteracoesConfiguracao`, desde que previsto em microtask escritora. A evidência preliminar só aprova quando há verificadores obrigatórios identificados e planejados tanto na base como na árvore final, sem substituições ou dispensas; revalida a decisão contra o plano e o relatório. `test/tools-obrigatorias-codex.test.mjs` cobre ausências, perfil manual, ID dispensado e fluxo completo com Git real e Codex simulado. Comandos iguais não provam semântica igual: a revisão ainda precisa avaliar a mudança, e a evidência não certifica a execução. A lista de configurações não é exaustiva. Relatórios anteriores à versão 11 exigem nova coleta.

## HC-209 — skill principal não orientava o fluxo do motor disponível

**Corrigido na documentação da skill.** A skill principal encaminhava apenas para classificação e checklist, sem instruções para usar os comandos existentes de abertura, planejamento assinado, despacho, integração, revisão, evidências e gate preliminar. A referência `skills/hii/references/execucao-codex.md` descreve a ordem, tratamento de falhas e limites sem alegar fecho ou certificação. O instalador copia recursivamente a referência; isso não implementa os comandos ainda ausentes nem prova execução automática da skill.

## HC-210 — resposta do especialista contendo apenas espaços era aceita

**Corrigido no adaptador Codex.** O resultado de processo concluído era aceito quando o texto era apenas espaços ou um valor JSON não textual. Agora sucesso exige mensagem textual não vazia após remoção de espaços. `test/codex.test.mjs` cobre resposta vazia, espaços, objeto e número; isso não comprova que o resumo corresponda ao diff, que continua sujeito às demais verificações do despacho.

## HC-211 — sessão de despacho não podia ser associada após remover worktree

**Mitigado para novas tentativas.** O despacho registra no checkpoint o caminho real do posto temporário antes de removê-lo. `medirSessaoDaTentativa` exige plano vigente e tentativa única, busca a sessão pelo ID registrado e compara o checkout informado pelo transcript com o caminho capturado. Se o diretório já foi removido, a comparação é literal e o resultado indica `caminho-registrado`; não comprova autoria, identidade do diretório após a remoção ou sessões filhas. Tentativas antigas sem caminho não são recuperadas automaticamente; custo faturado e associação da sessão condutora permanecem desconhecidos. Testes usam Git real e Codex simulado (`test/tools-obrigatorias-codex.test.mjs` e `test/sessoes-codex.test.mjs`).

## HC-212 — medição de tentativa não estava acessível pela CLI

**Corrigido para consulta individual.** `medicao --execucao <id> --tentativa <id> --sessoes <diretorio>` chama o vínculo de HC-211, retorna tokens mesmo se faltar tarifa e informa que a condutora e filhos não estão incluídos. Falha de identidade ou tentativa retorna erro; uso estrutural incompleto retorna saída inconclusiva. `test/tools-obrigatorias-codex.test.mjs` exercita a CLI com plano assinado, Git real e sessão Codex simulada, inclusive tarifa desconhecida. Não é agregado da execução nem faturamento.

## HC-213 — CLI media tentativas individualmente sem resumo de sessões registradas

**Mitigado para tentativas registradas.** `medicao --execucao <id> --sessoes <diretorio>` associa todas as tentativas do checkpoint, rejeita total em caso de falha ou sessão duplicada e agrega tokens por modelo em inteiros exatos. O equivalente de API só é somado quando todas as parcelas possuem tarifa e uso completos; fontes individuais permanecem no resultado. Testes cobrem duplicidade, ausência, modelo sem preço, precisão decimal e CLI com Codex simulado. Chamadas que falharam antes de registrar tentativa, gate, sessão condutora e filhos não estão incluídos; não é custo total nem faturado.

## HC-214 — falhas do despacho podiam desaparecer da medição

**Mitigado para falhas capturadas.** Após iniciar o adaptador, erros retornados pelo Codex e falhas de validação posteriores passam a gerar tentativa `falhou` no checkpoint, com sessão e uso quando disponíveis. A gravação é recusada se estado, árvore ou plano mudarem; uma sessão ausente mantém o resumo de tentativas inconclusivo. `test/plano-codex.test.mjs` cobre erro do Codex, alteração fora do conjunto e pré-checagem que modifica a proposta. Uma interrupção abrupta antes da gravação ainda pode perder a tentativa; recuperação durável de intenção e custo faturado permanecem pendentes.

## HC-215 — medição exigia transcript que o despacho efêmero não grava

**Corrigido para uso registrado.** O adaptador chama `codex exec --ephemeral`; a ajuda da CLI instalada informa que esse modo não persiste arquivos de sessão. A medição agora usa por padrão os eventos de uso já guardados no checkpoint e aceita `--sessoes` para consultar explicitamente transcripts disponíveis. Valores ausentes, inclusive modelo padrão e gravação de cache, permanecem nulos; modelo solicitado não comprova o modelo efetivo, e custo sem dados é desconhecido. Testes cobrem resposta típica efêmera e CLI com processo simulado. A condutora, filhos, gate e interrupções antes do registro continuam fora do agregado.

## HC-216 — interrupção abrupta podia apagar intenção de despacho

**Mitigado com intenção durável.** Antes de enviar o prompt, o motor grava tentativa `executando`, plano, fingerprint, posto e PID do motor; o adaptador registra o PID do processo antes de enviar a entrada. Resultado ou falha atualiza a mesma tentativa. `recuperar` recusa processo ativo ou não identificável e, se motor, processo e grupo não estiverem vivos, marca a tentativa como `interrompida`, sem inventar uso. O teste `test/plano-codex.test.mjs` confirma o estado visível ao processo simulado, verifica os casos de recuperação e encerra um processo real do motor durante despacho simulado para conferir intenção e trava persistentes. A política posterior de recuperação da trava órfã está em HC-217; PID pode ser reutilizado, descendentes que abandonaram o grupo não são detectados e worktrees órfãos não são removidos automaticamente.

## HC-217 — trava órfã impedia recuperação de despacho interrompido

**Mitigado para despacho identificado.** `recuperar` verifica trava regular com identidade, intenção única, vínculo com o PID do motor, plano, ramo e fingerprint, além da ausência dos processos e do grupo registrados. Arquiva a trava anterior com nome único antes de adquirir uma nova e marcar a tentativa interrompida. Travas inválidas, de outros comandos, processos vivos ou não identificáveis continuam recusados. `test/plano-codex.test.mjs` cobre trava ativa, malformada, órfã e interrupção real com filho ainda ativo. O arquivo arquivado e worktrees órfãos são preservados; PID reutilizado pode impedir recuperação, e descendentes que deixaram o grupo não são detectados.

## HC-218 — instalador aceitava skills com referências ausentes

**Corrigido na instalação.** A pré-verificação examinava apenas os cinco arquivos `SKILL.md`; uma referência ou auxiliar importado ausente podia resultar em instalação aparentemente concluída e falha posterior. O instalador verifica os recursos atualmente citados e as dependências locais dos auxiliares antes de criar o destino. `test/instalacao-core.test.mjs` remove cada um dos 11 arquivos em cópia temporária e confirma recusa sem publicação. A lista precisa acompanhar novas referências adicionadas às skills.

## HC-219 — Referências históricas sem validação automática

A tabela de evidências indicava associações por texto, mas o verificador só exigia campos preenchidos. Uma referência removida ou incorreta poderia permanecer sem aviso. O verificador agora compara as menções literais dos testes de origem, normalizando zeros à esquerda, e exige a existência dos testes do destino citados. A verificação não demonstra execução, cobertura ou equivalência funcional.

## HC-220 — Auditoria histórica considerava testes não versionados

A validação das referências consultava todos os arquivos `.mjs` da pasta local de testes da origem, inclusive arquivos não versionados. Um arquivo local podia alterar o resultado da auditoria do commit fixado. A verificação agora usa a lista de testes versionados pelo Git, coerente com o gerador das referências. Isso continua sendo uma conferência textual, não uma prova funcional.

## HC-221 — Diferença de cobertura de lentes no gate

No momento do achado, a origem exigia respostas das lentes configuradas no risco alto, com exceção explícita; o gate Codex exigia cada lote e a passada de conjunto, mas despacha somente um revisor por lote e não implementa a mesma multiplicidade de lentes. Teste integrado com processo Codex simulado confirmou que a falha do segundo lote interrompe a execução após o primeiro responder. A cobertura de múltiplas lentes e o fecho integrado estavam pendentes.

A [auditoria das lentes](docs/auditoria-lentes.md) distingue seleção, despacho, consolidação, convergência e medição; dois testes originais de seleção e elenco passaram, sem provar integração ao gate.

HC-221 — avanço: o gate da execução seleciona lentes pelo diff, despacha cada uma em cada lote com seu especialista, perfil e contrato, consolida os vereditos e registra as chamadas. Lente cortada, contrato truncado ou despacho sem resultado interrompem a rodada. O estado vincula a política e invalida registros anteriores ou com matriz incompleta; testes usam um Codex simulado. A revisão de microtask, convergência, exceção histórica por risco e painel ainda não são equivalentes; não há medição real de qualidade ou cobrança.

## HC-222 — Falha do gate perdia uso parcial e mantinha aprovação anterior

Uma falha posterior a um despacho bem-sucedido não registrava os tokens já conhecidos e podia deixar o gate anterior válido. O gate agora persiste a intenção antes do despacho, invalida o resultado anterior enquanto a nova tentativa não termina, e grava um diário JSONL por rodada com início e fim dos despachos e uso disponível, sincronizado após cada evento. Em caso de falha capturada marca a tentativa como falha sem sobrescrever alterações concorrentes; interrupção abrupta deixa tentativa em execução. O teste usa processo simulado e verifica registro dos tokens e invalidação da aprovação anterior. O diário não transforma tokens em cobrança faturada nem integra automaticamente o uso parcial ao agregado; um processo interrompido antes do evento final pode ter uso desconhecido, e a recuperação automática de trava do gate continua pendente.

HC-222 — avanço: `medicao --execucao` agora lê os diários de gate em campo separado e informa tokens conhecidos mesmo em tentativas falhas ou interrompidas. Dados incompletos, sessão ausente ou duplicada impedem total completo e equivalente de API. O teste cobre o comando com Git real e registros simulados. A soma global com microtasks, condutora e filhos não é inferida; os diários locais podem ser alterados e não comprovam faturamento.

## HC-223 — Gate vigente não reconstruía os lotes nem o veredito das lentes

A verificação checava a matriz registrada, mas não reconstituía os lotes previstos no diff nem a consolidação das respostas. Uma matriz com um lote e suas lentes removidos podia parecer completa. A verificação agora reconstrói o plano com os parâmetros registrados, compara a cobertura, valida cada resposta, reconsolida o resultado e recusa divergências. Testes com Git e Codex simulado removem um lote inteiro e alteram um veredito individual. Isso detecta inconsistências, mas não autentica o arquivo de estado contra alteração deliberada.

## HC-224 — Recuperação de gate interrompido

Uma interrupção abrupta deixava a trava do gate sem recuperação automática. O gate registra o PID de cada processo antes de enviar o prompt; `recuperar --gate` confere intenção, plano, árvore, diário, trava e ausência dos PIDs e grupos registrados antes de arquivar a trava e marcar a tentativa interrompida. Além dos testes com diário simulado, `test/gate-interrupcao-real.test.mjs` mata o processo real do motor, confirma recusa enquanto o revisor simulado está vivo e recupera após o encerramento de seu grupo (teste ignorado no Windows). Uma interrupção antes da gravação do PID continua exigindo inspeção manual; processos que abandonam seu grupo não são detectados e o uso pode ser desconhecido.

## HC-225 — Garantias do checklist condensadas em excesso

A comparação com `skills/hii/references/direto.md` da origem mostrou que o resumo Codex não explicitava a preservação de limites fixados pelo pedido, a fonte de configuração e a ausência de alteração em operação negada. O checklist e o planejamento enxuto agora expressam essas garantias e preservação do contrato de erro. São instruções para a sessão, não prova de execução ou de revisão independente; as demais diferenças de fluxo da auditoria permanecem abertas.

## HC-226 — Falta de prova integrada entre microtask, evidência e gate

Os componentes tinham testes separados, sem uma verificação do encadeamento completo até o gate preliminar após a integração de múltiplas lentes. O teste em `test/tools-obrigatorias-codex.test.mjs` agora percorre abertura, plano assinado, despacho Codex simulado, integração, revisão da microtask, conclusão, coleta de evidência e gate preliminar. Ele recusa o gate antes da evidência e após uma alteração da árvore; também verifica a invalidação do gate e da evidência. Isso não implementa o fechamento das fases, aval ou certificado, nem prova qualidade ou isolamento em arena.

## HC-227 — Diagnóstico de fases perdia nomes especiais e falhas da contagem

A leitura de `git diff --name-only` separava por quebra de linha e aceitava nomes escapados pelo Git; uma alteração de código podia deixar de acionar fases. A falha de `--numstat` também resultava em zero linhas. O contexto agora usa registros terminados em NUL, preserva nomes e recusa contagem inválida, truncada ou divergente. Teste com Git real e caminho contendo acento e quebra de linha verifica nome, número de linhas e gatilhos. O diagnóstico continua sem fechar fases ou certificar a execução.

HC-227 — verificação complementar: dois casos literais de `motor.test.mjs` da origem sobre condições e seleção de fases passaram no núcleo Codex. O seletor também executou todos os outros casos selecionados; isso não prova o fechamento das fases.

## HC-228 — Gate recusava caminhos especiais

O preparador do gate exigia cabeçalhos sem espaços e não reconhecia caminhos citados pelo Git. A captura agora desativa detecção de renomeação, lê a lista de nomes em registros NUL e confere seus nomes contra os blocos do patch; o decodificador reconhece escapes do Git e recusa caminhos ambíguos. Teste com Git real cobre espaços, acentos, tabulação, quebra de linha, configuração `core.quotePath=false` e renomeação tratada como remoção e adição. O gate continua recusando patches que não consegue identificar; o teste não prova isolamento da arena.

## HC-229 — Comparação aceitava gate e avaliação de outra árvore

O comparador exigia o mesmo comando de gate, mas não vinculava sua execução nem a avaliação à árvore final produzida por cada competidor. O executor agora registra o fingerprint final; o comparador exige correspondência com gate estável, avaliação e evidência do ciclo do motor. Testes verificam a rejeição de registros divergentes e a gravação no executor simulado. Esses vínculos não autenticam JSON, não provam cegueira nem resolvem o isolamento parcial da arena.

## HC-230 — Suíte herdava variáveis de capacidade e carregamento

O filtro de ambiente removia nomes comuns de segredos, mas preservava variáveis como `AWS_ACCESS_KEY_ID`, `SSH_AUTH_SOCK`, `LD_PRELOAD`, `PYTHONPATH` e `BASH_ENV`. A suíte agora herda apenas uma lista explícita de variáveis de sistema, caminho e localidade, e define homes e diretórios temporários próprios. O teste verifica a remoção dessas variáveis. Isso separa o ambiente do processo, mas não cria isolamento de rede ou de sistema de arquivos; invocar testes diretamente fora do runner não recebe essa proteção.

HC-130 — verificação de CI: uma execução recente concluiu a suíte, mas registrou que a auditoria cruzada não foi executada por falta do segredo de leitura. O workflow agora separa a checagem de disponibilidade da auditoria, para que a etapa ausente apareça como ignorada, além do aviso no resumo. Com credencial, o cabeçalho é passado por configuração temporária de ambiente, removida antes dos testes. A verificação da origem no CI permanece pendente enquanto o segredo não estiver disponível; o clone local autenticado continua sendo a evidência usada na auditoria.

## HC-231 — Associações manuais confundidas com imports

Quatro testes locais foram associados manualmente a entradas históricas, mas o cabeçalho descrevia todas as associações como imports comuns. As quatro referências agora estão identificadas como manuais; o verificador exige import textual comum nas demais e mantém a ressalva de que associação não prova cobertura ou equivalência. Testes Python verificam divergência e exceção manual explícita.

## HC-232 — Assinatura não vinculada à evidência e ao gate

A assinatura de árvore existia isoladamente, sem comando integrado ao resultado preliminar. `aval --assinar` agora exige evidência e gate preliminar vigentes e vincula a chave fixada, plano, evidência, gate e árvore; `aval --verificar` revalida esses vínculos. O teste integrado usa chave de teste e Codex simulado, verifica recusa sem TTY, alteração durante a assinatura, nova rodada e mudança da árvore. Posse da chave não comprova autoria humana; fases, fechamento e certificado continuam pendentes.

## HC-233 — Runtime da arena incompleto e dependente de núcleo privado

O preparador da variante HII copiava apenas parte da CLI pública e, quando presente, copiava e exigia `nucleo/bin/motor.mjs`; além disso, não reservava estado gravável para o motor. A arena agora copia `bin`, `lib`, `motor-core`, as cinco skills, dependências e a configuração Codex para um runtime descartável, sem copiar `nucleo`, e concede escrita a um diretório de estado separado. Links de dependência para fora de `node_modules` são recusados. Testes executam a CLI e abertura com estado separado, exercitam a política de escrita no sandbox e verificam recusa de link externo. A capacidade de ciclo completo continua falsa e o isolamento completo permanece pendente.

HC-233 — verificação complementar: o preflight da variante HII testa a CLI copiada e a escrita do estado dentro do sandbox; se a permissão de estado for retirada, o preflight recusa antes de iniciar o competidor. A abertura do motor também foi testada no sandbox local. A política ainda não comprova isolamento de todos os canais.

HC-023 — verificação complementar: uma sonda local conectou a um servidor TCP fora do sandbox e falhou dentro do perfil HII; as credenciais seguem negadas às ferramentas. Ainda não há canal autenticado e isolado comprovado para os subprocessos Codex do motor. O preflight HII agora recusa a rodada explicitamente, mesmo se a flag de ciclo completo for alterada. A sonda não cobre todos os canais de rede e a ponte experimental ainda não é uma solução validada.

## HC-234 — Worktree do motor não podia ser criado no sandbox da arena

O runtime HII abria a execução, mas a criação de worktrees falhava dentro do sandbox: os temporários e os metadados Git estavam protegidos contra escrita. A variante HII agora usa temporários no estado separado e recebe escrita explícita em `.git` do clone descartável; o preflight cria e remove worktrees de prova. Ao terminar, o executor recusa comparação se HEAD, branch, remotos ou número de worktrees divergirem. Os testes usam sandbox local e processos simulados. Essas verificações não autenticam metadados nem resolvem o canal interno, a contenção de descendentes ou o ciclo completo.

## HC-235 — Saída ilimitada de despacho podia esgotar memória

O adaptador acumulava stdout e stderr inteiros até o processo terminar. Um despacho com saída excessiva podia consumir memória sem limite. Agora há tetos de 8 MiB para stdout e 1 MiB para stderr; ao ultrapassá-los, o processo e seu grupo são encerrados, o despacho falha e o uso completo fica desconhecido. O log registra que houve corte. Testes usam processo simulado para os dois canais. A contenção continua limitada ao grupo de processos, sem garantia para descendentes que escapam dele.

## HC-236 — Testes históricos herdavam variáveis não filtradas

O executor de testes selecionados removia nomes comuns de segredos, mas ainda herdava capacidades como socket SSH, credenciais de nuvem e opções de carregamento. Ele agora usa lista explícita de variáveis de sistema e localidade e define homes e diretórios XDG temporários. Um teste verifica o ambiente, e o conjunto de casos selecionados é executado novamente. Isso não constitui sandbox de rede ou de arquivos.

## HC-237 — Diagnóstico de Construir omitia escritores de outros papéis

A origem considera qualquer microtask escritora candidata à fase Construir; o diagnóstico Codex filtrava pelo papel configurado e podia omitir uma candidata válida. A correspondência agora considera escopo efetivo do elenco, usa especialistas para fases fixas e respeita identificação de fase quando aplicável. O teste cobre escritores, leitura e alternativas. A associação continua sendo diagnóstico: não comprova a prova, a vigência ou o fechamento da fase.

## HC-238 — Diagnóstico não mostrava candidatos de segurança defasados

O diagnóstico agora compara a árvore atual aos fingerprints registrados nas microtasks candidatas concluídas para fases com revalidação. Ausência de registro produz estado indeterminado; uma árvore divergente indica necessidade de reauditoria. A indicação não demonstra que uma fase foi auditada nem reabre tarefas: integração ao laço e bloqueio do fechamento continuam pendentes.

## HC-239 — Gate preliminar aceitava candidata de segurança desatualizada

A coleta e verificação de evidências agora recusam candidatas concluídas de fases sujeitas a revalidação quando o fingerprint registrado é divergente ou ausente. O gate preliminar e o aval deixam de ser vigentes pelo mesmo caminho. O teste percorre coleta, gate e aval e altera o checkpoint para reproduzir registros antigos e incompletos. Isso ainda não comprova a conclusão das fases nem reabre automaticamente a microtask para reauditoria.

## HC-240 — Reauditoria bloqueava o ciclo sem permitir repetir a microtask

Ao terminar as microtasks, `proxima` agora seleciona a candidata concluída cuja fase exige revalidação e o despacho a executa novamente. O checkpoint mantém as tarefas concluídas e as dependências, registra outra tentativa e invalida evidência e aval anteriores antes do despacho. O teste de integração percorre despacho, integração, revisão, conclusão e nova coleta; o histórico anterior permanece. Ainda há uma limitação: uma candidata escritora que não precise alterar arquivos não pode concluir a reauditoria, pois o despacho exige patch; falta também provar e fechar todas as fases do ciclo.

## HC-241 — Reauditoria sem alterações exigia patch artificial

O especialista pode concluir uma reauditoria sem patch com parecer JSON validado como aprovado, sem perguntas ou critério pendente. O registro inclui fingerprint, parecer, hash do texto e medição; evidência e aval anteriores são invalidados antes da tentativa. O teste recusa parecer inválido e condicional e confirma a nova coleta após parecer aprovado. A aprovação é uma declaração do especialista e não comprova por si a cobertura nem a conclusão integral da fase.

## HC-242 — Reauditoria de leitura aceitava texto sem parecer

Uma microtask de leitura reexecutada podia atualizar o fingerprint mesmo que a resposta não contivesse aprovação estruturada. Ela agora aplica a mesma validação usada para reauditoria escritora sem patch e preserva o parecer no histórico. O teste simula checkpoint posterior com dependentes concluídos, recusa texto arbitrário e aceita parecer estruturado aprovado; o checkpoint simulado não demonstra um ciclo completo real.

HC-242 — verificação complementar: um fluxo em repositório Git temporário executa leitura, alteração de uma microtask dependente, rejeição de evidência defasada, reauditoria e nova coleta. O processo Codex é simulado; a sequência de checkpoint não é fabricada. A verificação não prova cobertura da fase nem certificação integral.

## HC-243 — Plano não avisava fases aplicáveis sem candidata

A avaliação do rascunho considera o diff atual, arquivos previstos para escrita e textos das microtasks para alertar sobre fases aplicáveis sem microtask candidata, respeitando dispensas explícitas. O aviso acompanha o resultado da aprovação assinada. O teste cobre fase ausente, dispensa e candidata presente; a correspondência continua sem comprovar a execução ou o fechamento da fase.

## HC-244 — Dispensa de fase era ignorada na reauditoria

Uma fase dispensada no plano assinado continuava sendo cobrada quando sua candidata estava desatualizada. O diagnóstico preserva a dispensa e a vigência, mas a seleção de reauditoria e a coleta preliminar deixam de cobrar essa fase. Um teste integrado compara a mesma sequência com e sem dispensa; a dispensa não aprova evidências por outros critérios nem comprova a conclusão do ciclo. A origem consultada filtra dispensas no fecho, enquanto sua reabertura antecipada não as filtra; este comportamento Codex corrige essa inconsistência.

## HC-245 — Vigência de reauditoria não conferia parecer nem plano

O diagnóstico usava apenas o fingerprint do registro concluído. Ele agora exige o plano vigente e, para reauditorias de leitura ou sem patch, confere o texto, seu hash e o parecer estruturado aprovado. O teste altera texto, parecer e vínculo ao plano e verifica a recusa da coleta. Registros antigos sem texto verificável ficam indeterminados e exigem nova reauditoria. Isso detecta divergências internas, mas não autentica o armazenamento contra alguém capaz de reescrever todos os campos.

## HC-246 — Coleta ignorava valores declarados no contrato do consumidor

A coleta preliminar agora executa a conferência literal de valores sobre o diff e a árvore imutável final, guarda as divergências e impede a aprovação quando existem; a consulta de vigência refaz a mesma verificação. O relatório avançou para a versão 12, de modo que relatórios anteriores exigem nova coleta. Testes integrados cobrem valores ausentes e presentes com Codex simulado. A detecção literal não comprova semântica, associação ao campo ou cobertura total; falta integrar o contrato e os achados às lentes do gate conforme a origem.

## HC-247 — Lentes não recebiam contrato e consumidor da árvore revisada

O gate vinculado a execução agora envia a cada lente e à revisão de conjunto a tabela do plano e os blobs regulares dos consumidores na árvore examinada. O hash desse contexto é persistido e recalculado ao verificar o gate; o formato passou à versão 3. Os testes capturam os prompts do Codex simulado, verificam todas as lentes e invalidam o hash adulterado. Arquivos fora da árvore, referências externas, arquivos especiais e conteúdo acima dos limites são recusados; suporte seguro a consumidores externos continua pendente. O texto é dado não confiável e sua presença não comprova compreensão do modelo.

## HC-248 — Gate recusava consumidor em commit imutável

Além dos consumidores da árvore revisada, o gate aceita `ref:<sha-completo>:<caminho>` quando o commit e o blob regular existem no mesmo repositório. O contexto registra commit e blob, mantém os limites de tamanho e não acompanha o movimento do branch. Testes cobrem a referência fixa e o fluxo de evidência e gate com Codex simulado. Referências por nome de branch e checkouts externos continuam recusados; falta fixá-los com segurança na aprovação do plano.

## HC-249 — Referência móvel do consumidor não era fixada na assinatura

O rascunho resolve referências `ref:<nome>:<caminho>` para commits completos e valida arquivo regular. A aprovação recusa movimento desde o rascunho ou durante a assinatura, inclui os commits no compromisso assinado e o gate lê a versão fixada mesmo se o branch avançar depois. O teste altera o branch antes e depois da assinatura e adultera o commit registrado; a assinatura deixa de valer no último caso. Planos assinados anteriormente com referências precisam ser aprovados novamente. Checkouts externos continuam sem suporte integrado no gate.

## HC-250 — Gate recusava consumidor de checkout externo

O rascunho agora captura a fotografia limitada de um consumidor em outro checkout cujo `origin` coincide, verifica arquivo regular dentro desse checkout e inclui o texto e seu hash na assinatura do plano. O gate usa a fotografia assinada mesmo se o arquivo mudar; uma mudança antes da aprovação exige novo rascunho. O teste recusa outro `origin`, detecta adulteração e confere o texto recebido pelas lentes com Codex simulado. A comparação de `origin` não autentica a identidade do servidor nem protege contra mudanças adversariais durante a leitura; conteúdo externo é tratado como dado não confiável.

## HC-251 — Planejamento não cobrava contratos acionados

A avaliação agora alimenta `faltasDasTabelas` com o gatilho calculado a partir do objetivo, texto do planejador e arquivos previstos para escrita. Ela também verifica que consumidores declarados estão acessíveis ao gate, incluindo as referências fixadas. O teste recusa tabela ausente e consumidor inexistente e aceita justificativa textual quando o gatilho não identifica consumidor por busca. Diferentemente da origem, o Codex ainda exige a tabela antes da aprovação mesmo quando há projetista no plano, pois ainda não integra a produção e revisão posterior da tabela; o ciclo completo permanece pendente.

## HC-252 — Projetista não podia propor tabela antes da aprovação

O comando `desenhar-contratos` permite a um projetista de leitura produzir uma tabela para o rascunho que a exige. O despacho roda em worktree temporário, valida a estrutura e confere árvore, ramo e estado; o resultado gera novo rascunho e ainda requer assinatura. O teste usa Codex simulado, recusa resposta vazia e alteração indevida e exercita a CLI. A proposta não comprova correção semântica, não completa a fase Desenhar nem porta o laço original; interrupção abrupta ainda exige recuperação manual e a medição agregada do comando não está integrada.

## HC-253 — Desenho interrompido e uso não tinham caminho operacional

`recuperar --desenho` recupera uma intenção identificável quando motor, filho e grupo terminaram e o rascunho, ramo e árvore continuam iguais. Arquiva a trava e marca uso desconhecido; não remove worktrees nem detecta descendentes fora do grupo. A medição apresenta tentativas de desenho separadamente, soma tokens conhecidos sem deduplicação e conserva total ou custo desconhecidos quando há sessões ou uso incompletos. O teste simula processo ativo e processo encerrado e verifica a medição; recuperação de processos não identificáveis continua exigindo inspeção.

## HC-254 — Especialistas não recebiam consumidores aprovados

A preparação das microtasks agora inclui a tabela e os consumidores fixados para projetista, provador e implementador, usando a árvore atual e as referências vinculadas à assinatura. O provador recebe orientação para testes e o implementador para saída compatível; antes ambos recebiam o bloco genérico de Construir. Testes verificam os três prompts e consumidores locais, por ref e por checkout. O contexto é dado não confiável e seu envio não prova que o modelo o compreendeu ou que os testes sejam suficientes.

## HC-255 — Fotografia externa lia arquivo antes de limitar tamanho e tipo

A captura do consumidor externo verifica previamente se o caminho final é arquivo regular e tem até 65536 bytes, recusando links simbólicos antes da leitura. Testes cobrem arquivo grande e link, além da verificação de `origin`. A checagem reduz o risco de leitura acidental e excesso de memória; ainda não elimina trocas adversariais entre verificação e leitura. Outro teste integrado confirma que consumidor encontrado por busca impede justificativa genérica sem tabela.

## HC-256 — Troca de consumidor externo entre verificação e leitura

A fotografia abre o arquivo com `O_NOFOLLOW` e leitura limitada, verifica pelo descritor em `/proc/self/fd` que ele pertence ao checkout, compara identidade e metadados antes e depois e reconfere os remotos. O conteúdo assinado vem desse descritor, não de uma segunda abertura por caminho. Testes existentes cobrem arquivo grande, link final, outro origin e alteração antes e depois da assinatura. A verificação exige Linux com procfs e não autentica o servidor remoto nem garante contenção contra um adversário com controle total do sistema.

## HC-257 — Gate aceitava estado EXECUTED sem plano ou evidência

O gate vinculado a execução agora exige plano assinado e evidência aprovada e vigente também em `EXECUTED`, e o registro versão 4 sempre vincula o hash da evidência. A consulta revalida esse vínculo; relatórios de gate anteriores exigem nova execução. O teste recusa estado fabricado e percorre plano, microtask e evidência reais com Codex simulado antes de testar o gate. A mudança de status para EXECUTED no teste é simulada: a transição integral e a conclusão das fases ainda não existem.

## HC-258 — Não havia transição verificável para EXECUTED

`concluir-execucao` verifica o plano assinado, evidência vigente, checkpoint completo, registros das microtasks, correspondência das fases aplicáveis e revalidação exigida. A fase Provar exige prova vermelha registrada; dispensas do plano são preservadas. O gate final revalida o fecho e seu vínculo à evidência. Testes cobrem fase ausente, registro adulterado, prova vermelha ausente, estado fabricado e execução com Codex simulado. A correspondência segue a cobertura por microtasks da origem e não comprova qualidade semântica, autoria ou certificação; estado ainda não é autenticado contra reescrita integral.

## HC-259 — Gate final não promovia revisão nem aceitava aval final

O gate final aprovado e vigente promove a execução de `EXECUTED` para `REVIEWED`; resultado reprovado ou tentativa posterior interrompida mantém ou retorna a `EXECUTED` e invalida o aval anterior. A assinatura por chave agora aceita o gate final em `REVIEWED`, mantendo suporte ao aval preliminar. Teste integrado cobre reprovação, promoção, assinatura e falha em nova revisão com Codex simulado. Posse da chave não comprova autoria humana e ainda não há certificado.

## HC-260 — Fecho ignorava a guarda anti-sabotagem

O fecho agora reconfere o diff entre base e árvore final e recusa achados ou alterações de arquivos que definem a régua, mesmo quando a evidência preliminar passou. O hash do resultado integra o fecho e é revalidado pelo gate final. A enumeração de nomes usa NUL para preservar caminhos especiais. Testes cobrem supressão de lint, alteração de configuração e caminho com quebra de linha. A guarda usa padrões conhecidos e não prova ausência de sabotagem; fechos anteriores precisam ser refeitos.

## HC-261 — Guarda bloqueava alterações legítimas de régua

O plano assinado pode declarar aceite específico por arquivo em `aceitesDeRegua`, com motivo e correspondência em `alteracoesConfiguracao`. A aprovação exibe aviso e o fecho registra e revalida os aceites efetivamente usados. Padrões suspeitos continuam bloqueando, assim como arquivos sem aceite. Testes cobrem esses casos, validação do plano e adulteração do registro. O aceite comprova posse da chave, não autoria humana; fechos anteriores precisam ser refeitos.

## HC-262 — Guarda omitia arquivos versionados sob node_modules

A guarda anti-sabotagem agora consulta toda a árvore capturada, inclusive arquivos versionados em `node_modules`, tanto para padrões suspeitos quanto para arquivos de régua. Teste com repositório Git real cobre uma supressão de teste e alteração de manifesto nesse caminho. Arquivos ignorados que não entram na árvore continuam fora da análise; a guarda não prova ausência de sabotagem.

## HC-263 — Seleção de fases omitia dependências versionadas

O contexto da cadeia agora inclui arquivos versionados sob `node_modules` nas listas e contagens do diff, em consonância com a árvore revisada pelo gate. Um teste com Git real confirma que código alterado nesse caminho aciona a condição de código e não é tratado como ausência de diff. Arquivos ignorados não capturados na árvore continuam fora do diagnóstico.

## HC-264 — Skill omitia fecho e gate final disponíveis

A referência operacional da skill `hii` agora descreve o fecho por cobertura, reauditoria, gate final e aval por chave, bem como o aceite específico de régua no plano. A auditoria de skills foi reconciliada com esses comandos. A referência não afirma conclusão semântica, autoria humana ou certificação; o ciclo automático continua pendente.

## HC-265 — Guarda confundia conteúdo adicionado com cabeçalho do diff

Uma linha adicionada que começava com dois sinais de mais e espaço era confundida com o cabeçalho de arquivo Git e não passava pela busca de padrões. A guarda agora distingue cabeçalhos de trechos efetivos do diff. O teste com Git real reproduz a omissão com uma supressão de lint e confirma a detecção; a guarda permanece limitada aos padrões conhecidos.

## HC-266 — Plano herdado de PR apresentava custo e comando indisponíveis

O gerador de plano de revisão de PR agora informa valor numérico válido explicitamente identificado como equivalente estimado de API, distinto de cobrança, e preserva desconhecido quando o valor é ausente ou inválido. A saída informa que a rodada de PR não está integrada à CLI Codex, em vez de recomendar um comando indisponível. O componente continua isolado; não comprova cálculo, custo faturado ou revisão integrada.

## HC-267 — Recomendação herdada citava laço e comandos indisponíveis

A recomendação isolada de modo agora aponta os comandos Codex de preparação, despacho e gate com execução identificada e não promete laço automático ou certificação. O modo manual não é descrito como ausência total de agentes. O componente segue sem integração com a CLI de modo; o teste cobre sua saída, não o ciclo completo.

## HC-268 — Evento JSON sem objeto podia interromper o adaptador

O leitor de eventos do Codex rejeita valores JSON que não sejam objetos com tipo textual, incluindo `null`, antes de acessar seus campos. Um binário simulado envia esses eventos junto de uma resposta aparentemente válida; o despacho deve retornar falha controlada. O teste não substitui a validação de todo o protocolo ou uma execução real.

## HC-269 — Triagem aceitava contagem inválida ou falhava com lista malformada

A triagem classifica como pesada e indica incerteza quando a entrada, a lista, um caminho ou a quantidade esperada são inválidos, quando há duplicatas ou quando a lista excede a quantidade esperada. Antes uma contagem textual inválida podia resultar em faixa leve e entradas malformadas podiam lançar exceção. Testes cobrem os casos; a rodada integrada de PR continua pendente.

## HC-270 — Fecho de Provar examinava apenas a primeira candidata

Quando havia várias microtasks candidatas concluídas, o fecho podia recusar Provar por escolher a primeira mesmo se outra possuísse prova vermelha registrada. Agora seleciona uma candidata com a prova exigida e continua recusando quando nenhuma a possui. Teste unitário cobre as duas situações; a cobertura por microtasks não comprova qualidade semântica nem certifica o ciclo.

## HC-271 — Fecho podia registrar candidata diferente da revalidada

Quando uma fase tinha várias candidatas e apenas uma estava vigente na árvore atual, o diagnóstico considerava a fase vigente, mas o fecho registrava a primeira candidata concluída, mesmo desatualizada. O diagnóstico agora informa a vigência por candidata e o fecho escolhe somente entre as vigentes nas fases que exigem revalidação. Teste cobre seleção e ausência de candidata vigente; não comprova qualidade semântica.

## HC-272 — Reauditoria de Provar podia escolher candidata sem prova

Em fase Provar configurada para revalidação por mudança de árvore, a vigência agregada podia se apoiar em candidata atual sem prova vermelha e impedir a reauditoria da candidata que tinha a prova. O diagnóstico agora considera somente candidatas com prova registrada para essa fase, e a preparação escolhe uma delas para reauditar; o fecho aplica o mesmo predicado. Testes cobrem candidata atual sem prova, candidata com prova desatualizada e vínculo ao plano; um teste da preparação usa Git real e plano assinado com checkpoint sintético. Isso não comprova uma prova vermelha real nem o ciclo automático completo.

## HC-273 — Cálculo de custo podia produzir infinito

Os auxiliares de cálculo e soma numérica agora retornam custo desconhecido quando a operação excede a faixa finita, mesmo que todas as entradas sejam individualmente finitas. Teste cobre estouro no cálculo e na soma. O equivalente decimal de API continua separado e não representa cobrança da assinatura.
