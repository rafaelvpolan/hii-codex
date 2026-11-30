# Análise das diferenças de módulos

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Foram comparados os módulos normalizados sem comentários. As evidências abaixo cobrem apenas as diferenças indicadas; integração do ciclo e equivalência das demais funções não estão comprovadas.

| Módulo | Diferença analisada | Evidência e pendência |
| --- | --- | --- |
| `base.mjs` | Registro novo usa permissão restrita; o leitor ignora e o relatório contabiliza registros malformados; o payload avisa sobre corrupção e formato inline não lido. O relatório não afirma que o gate já alimenta a base automaticamente. | `test/base-cli.test.mjs` e sete casos originais no seletor; HC-132 a HC-134. Permissões de arquivos existentes e integração ao gate permanecem pendentes. |
| `independencia.mjs` | Reúne aliases das configurações reconhecidas na raiz e nas pastas ancestrais dos arquivos, considera destinos alternativos e usa análise sintática em JS/TS e recusa prova de independência quando há alvo dinâmico desconhecido, arquivo ausente, configuração inválida, herança ou referências não resolvidas. | `test/independencia-alias.test.mjs` e oito casos originais de `motor.test.mjs` no seletor; HC-124 a HC-127. Configurações de ferramentas adicionais, herança e integração ao ciclo permanecem pendentes. |
| `grafo-do-diff.mjs` | Inclui destinos alternativos dos aliases e informa configurações ou arquivos ilegíveis. | `test/independencia-alias.test.mjs`; HC-125. Os avisos precisam ser consumidos pelo gate integrado; resolução de herança permanece pendente. |
| `texto.mjs` | Preserva fronteira entre tokens ao remover comentários JSONC e rejeita comentário de bloco incompleto. | `test/review-pilha.test.mjs`; HC-120. A resolução de aliases consumidora continua parcial. |
| `achados.mjs` | Normaliza gravidade e classe de achados legados para não perder a classificação em rodadas anteriores. | `test/revisao-core.test.mjs`; HC-108. A interpretação integrada pelo gate permanece pendente. |
| `contrato.mjs` | O alerta de caminho externo dispensa apenas correspondência exata em contratos declarados, em vez de aceitar sufixo comum; isso evita ocultar caminho externo diferente. | `test/contrato-historico.test.mjs`; execução do alerta no planejamento integrado pendente. |
| `saida-curta.mjs` | Identifica inconsistência entre classe e classificação; sinaliza quantos achados excedem os oito exibidos. | `test/review-pr-core.test.mjs` e caso original E-143 no seletor; HC-129. O armazenamento do detalhe e a passagem dos achados pelo gate integrado permanecem pendentes. |
| `aprendizados.mjs` | Recusa documento de aprendizados cuja identidade do repositório diverge. | `test/aprendizados-core.test.mjs`; HC-049. Integrar promoção e leitura ao ciclo. |
| `cadeia.mjs` | Recusa fases duplicadas, condições inválidas e fase aplicável sem especialista. | `test/cadeia-core.test.mjs`; HC-044 a HC-046. Integração de fases pendente. |
| `contrato-do-repo.mjs` | Na ausência de configuração instalada, seleciona instruções dos diretórios dos arquivos informados, com prioridade ao override; recusa instrução detectada mas ilegível ou externa e informa ausência e truncamento. | `test/perfil-core.test.mjs`; HC-065. Nomes alternativos, instruções globais e integração permanecem pendentes. |
| `contratos.mjs` | Generaliza mensagens e recusa consumidor local resolvido fora da árvore. | `test/contratos-core.test.mjs`; HC-069 e HC-070. Troca concorrente e ciclo pendentes; HC-092 preserva alerta explícito de DTO de saída. |
| `despacho.mjs` | Adapta perfil padrão ao Codex e limita leitura de manifestos à árvore real do repositório. | `test/despacho-core.test.mjs` e `test/seletores-historico.test.mjs`; HC-085. Corridas de links e integração pendentes. |
| `valvulas.mjs` | Classifica configuração do Codex, retém válvulas entre etapas e trata escrita paralela como alteração da régua. | `test/valvulas-core.test.mjs`; E-059 e E-096 testados isoladamente. Aval e certificado no ciclo pendentes. |
| `estado.mjs` | Valida IDs e números de revisão antes de compor caminhos. | `test/estado-core.test.mjs`; HC-030. Recuperação e concorrência do ciclo pendentes. |
| `evidencias.mjs` | Escrita temporária exclusiva com nome aleatório e limpeza. | `test/escrita-atomica.test.mjs` e `test/evidencia-core.test.mjs`; HC-059. Persistência transacional integral pendente. |
| `isolamento.mjs` | Diretório de onda único e limpeza restrita aos worktrees criados pelo processo. | `test/isolamento-core.test.mjs`; HC-017. Recuperação após interrupção e integração pendentes. |
| `lotes.mjs` | Recusa veredito ausente ou inválido e impede aprovação de cobertura não vista. | `test/lotes-core.test.mjs`; HC-019. Integração das lentes pendente. |
| `veredito.mjs` | Valida identificadores de lentes e recusa diretório de lentes symlinkado observado. | `test/veredito-core.test.mjs`; HC-018. Corridas concorrentes ainda exigem análise. |
| `chave-humana.mjs` | Remove instrução do provedor anterior e valida campos antes de construir mensagem assinada. | `test/chave-humana-core.test.mjs`; HC-058. Confiança da chave e integração ao aval pendentes. |
| `custo-por-papel.mjs` | Propaga custos desconhecidos e recusa totais não finitos. | `test/custo-por-papel.test.mjs`; HC-062 e HC-072. Sessão condutora e ciclo pendentes. |
| `decisao.mjs` | Usa segunda opinião Codex estruturada em lugar do provedor anterior, com revisão preventiva em falha. | `test/decisao-core.test.mjs`; HC-050. Medição agregada e ciclo pendentes. |
| `medicao-total.mjs` | Estima duração e equivalente de API de despachos por histórico compatível, sem presumir cobrança. | `test/estimativa-historica.test.mjs`; E-250 parcial. Condutor, gate, verificações e uso no ciclo pendentes; ver [auditoria da medição](auditoria-medicao.md). |
| `medicao.mjs` | Interface parcial específica do Codex, sem custo faturado presumido; a sessão condutora permanece desconhecida. | `test/medicao-core.test.mjs`; HC-055 e HC-061. Parte das funções históricas não foi portada. |
| `modo.mjs` | Mantém custo desconhecido e não libera laço com teto não verificável; distingue tarefas de desenho sem estimar passadas. | `test/modo-core.test.mjs`; HC-013 e HC-071. Integração e freio por equivalente pendentes. |
| `revisao.mjs` | Despacha lentes em paralelo sem sinal de cache anterior; recusa respostas inválidas e sinaliza cobertura incompleta. | `test/revisao-core.test.mjs`; HC-040 a HC-043. Gate e certificado pendentes. |
| `git.mjs` | Grupo de processos e namespace opcional para encerramento de descendentes. | `test/processo-core.test.mjs`; HC-047 e HC-048. Contenção completa não comprovada em todos os ambientes. |
| `harness.mjs` | Substitui protocolo anterior pelo adaptador Codex e envia política genérica de banco no prompt, sem prometer equivalência de ferramentas. | `test/harness-core.test.mjs` e `test/codex.test.mjs`; HC-001, HC-008 e HC-087. Ciclo, autorização de ferramentas e isolamento completo pendentes. |
| `lente-microtask.mjs` | Exige escopo de leitura antes do despacho. | `test/lente-core.test.mjs`; HC-038. Gate integrado pendente. |
| `refino.mjs` | Exige especialista escritor e apresenta avisos de contrato. | `test/refino-core.test.mjs`; HC-039 e HC-067. Skill e fluxo completos pendentes. |
| `pre-checagem.mjs` | Restringe caminhos e nomes ambíguos, e marca rejeições inseguras como inconclusivas. | `test/pre-checagem-core.test.mjs` e `test/historico-pre-checagem.test.mjs`; HC-035 e HC-073. Concorrência e ciclo pendentes. |
| `progresso.mjs` | Usa identificador único por despacho e compara checkout por caminho exato. | `test/progresso-core.test.mjs`; HC-057. Uso no ciclo pendente. |
| `modo-de-trabalho.mjs` | Avalia risco antes de classificar documentação como simples. | `test/modo.test.mjs`; HC-006. Revisar entrada de todos os sinais no ciclo. |
| `review-pr.mjs` | Um arquivo conta em uma categoria de escopo, mesmo quando é documentação em pasta de testes. | `test/review-pr-core.test.mjs`; HC-060. Auxiliares e fluxo de PR pendentes. |
| `zambot.mjs` | Adapta schema ao Codex e valida regras localmente; cobertura incompleta ou veredito inválido não prossegue. | `test/lotes-core.test.mjs`; HC-020 e HC-074. Validar fluxo completo do gate. |
| `vermelho.mjs` | Valida caminhos e evita usar diretório symlinkado observado na árvore descartável. | `test/vermelho-core.test.mjs`; HC-052. Troca concorrente e prova integrada pendentes. |
| `operacoes-de-arquivo.mjs` | Move sem sobrescrever destino e tenta reverter lote após falha. | `test/operacoes-core.test.mjs`; HC-026. Recuperação após interrupção e concorrência pendentes. |
| `requisitos.mjs` | Evidência ausente de um critério é registrada como falta de prova. | `test/requisitos-historico.test.mjs`; HC-075. A execução dos testes e o fecho precisam ser validados no ciclo. |
| `risco.mjs` | Detector de títulos ignora grupos e modificadores de teste que não constituem prova confiável. | `test/requisitos-historico.test.mjs`; HC-076. A ligação entre testes executados e requisitos continua pendente. |
| `perfil.mjs` e `escopo-da-entrega.mjs` | Recusam perfil ou teto explicitamente inválidos, em vez de tratá-los como limite informativo. | `test/escopo-historico.test.mjs`; HC-077. Divergência deliberada de E-274; integrar o erro no ciclo. |
| `dispensa-de-fase.mjs` | Revalida a dispensa antes de excluir fases. | `test/dispensa-historico.test.mjs`; HC-080 e E-281. Fecho integrado pendente. |
| `decisoes-do-dono.mjs` | Valida data e exige título real para seção Markdown citada. | `test/decisoes-historico.test.mjs`; HC-081 e HC-082. Autoria, outros formatos e aval Codex pendentes. |
| `preservacao.mjs` | Exige `true` booleano ao confirmar valores de contratos antes de preservar trabalho. | `test/preservacao-historico.test.mjs`; HC-083 e E-271. Ciclo integrado pendente. |
| `derivados.mjs` | Critérios derivados ausentes não viram validação vazia; escopo exige binário e conjunto de arquivos correspondentes. | `test/derivados-core.test.mjs`; HC-033, HC-078 e HC-079. Regra de arquivos mais estrita que E-282; validar fluxo de aprovação. |
| `desenhar.mjs` | Remove estimativa fixa de custo e preserva achados ambíguos como correção. | `test/desenho-sabotagem.test.mjs` e `test/historico-desenho.test.mjs`; HC-056 e HC-068. Gate integrado pendente. |
| `despacho.mjs` | Perfil sem correspondência usa marcador do modelo padrão do Codex em vez de nome do provedor anterior. | `test/codex.test.mjs` cobre uso do modelo do perfil e marcador; HC-064. Validar passagem pelo ciclo. |
| `modo-execucao.mjs` | Dispensa exige modo explícito e gera `DISPENSADO`, não `APPROVED`. | `test/modo-execucao-core.test.mjs`; HC-036. Consumidores e certificado pendentes. |
| `incremental.mjs` | Sem histórico completo e válido, nenhuma lente é pulada. | `test/incremental-core.test.mjs`; HC-053. Verificar integração com o gate. |

Os outros módulos diferentes permanecem em análise. Nenhum item desta tabela certifica equivalência ponta a ponta.
