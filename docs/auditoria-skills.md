# Auditoria das skills

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Esta comparação examina os fluxos e arquivos, não certifica execução. Instruções e nomes particulares da instalação de origem devem ser generalizados para o repositório-alvo e para o Codex.

| Skill da origem | Destino | Comportamento observado e lacunas |
| --- | --- | --- |
| `hii` | `skills/hii/SKILL.md` | A origem orienta ciclo com abertura, plano, fases, despacho, revisão, aval, evidências e fecho, além de referências por etapa. O destino classifica risco, fornece checklist e descreve o fluxo parcial real em `skills/hii/references/execucao-codex.md` (HC-209); `bin/hii.mjs` oferece abertura, rascunho, assinatura, despacho isolado, revisão de microtask e gate, além de `modo` e base manual. Fases, laço e fecho completo não estão integrados. |
| `hii-plan` | `skills/hii-plan/SKILL.md` | O destino descreve estudo e implementação na mesma sessão, cobertura de cenários, revisão e verificação; não reproduz o fluxo completo da origem; a CLI registra e assina rascunho com verificações parciais e despacho vinculado, mas reconciliação e fecho ainda faltam. |
| `hii-review` | `skills/hii-review/SKILL.md` | O destino pede revisão do diff e comunicação de achados; não oferece o fluxo completo da origem; há gate Codex isolado e associado à execução, com seleção de lotes e verificação de cobertura, mas sem fecho do ciclo. |
| `hii-review-pr` | `skills/hii-review-pr/SKILL.md` | O destino orienta verificar PR, head e CI e exige autorização para publicar. Os auxiliares `triagem.mjs`, `ancoras.mjs` e `diff-git.mjs` foram adaptados e testados isoladamente; `pilha.mjs` foi portado com validações parciais; `apoio.mjs` e `rodada.mjs` ainda não estão presentes; as referências foram adaptadas para orientação manual; critérios e arquitetura de dados entram no pedido das lentes do núcleo, mas não há rodada de PR integrada. Há funções parciais em `motor-core/lib/review-pr.mjs`, ainda não integradas. |
| `hii-refinar` | `skills/hii-refinar/SKILL.md` | Adaptada ao Codex para refino e verificações explícitas; módulo de refino existe, mas despacho integrado, lente pós-refino, reparo e certificado do ciclo permanecem pendentes. |

As referências individuais de `skills/hii/references/` foram condensadas parcialmente em `skills/hii/references.md`; `hii-plan/references/enxuto.md` foi adaptada ao Codex. A referência de execução Codex descreve os comandos efetivamente disponíveis; persistem diferenças de fluxo e a comparação funcional item a item continua pendente. `instalar.sh` instala as cinco skills existentes e exige `HII_CODEX_HOME`; ele instala também refino, mas não torna disponível a CLI completa. A execução real do motor e sua integração com a arena seguem bloqueadas por HC-023 e HC-066.

## Referências da skill principal

A classificação abaixo compara o conteúdo e os comandos citados com o destino público. “Parcial” não indica integração do ciclo.

| Referência da origem | Função | Situação no destino |
| --- | --- | --- |
| `aprovacao.md` | Aprovação de plano, autoaprovação e aval humano. | Parcial: a CLI permite assinar e verificar o rascunho por chave opcional; não verifica autoria humana por sessão Codex nem integra todos os avais (HC-002). |
| `cadeia.md` | Seleção e execução de fases. | Parcial: regras de cadeia extraídas; comandos de fases e ciclo ausentes. |
| `diagnostico.md` | Diagnóstico de estados e próximos comandos. | Ausente como fluxo: a CLI publicada não oferece os comandos citados. |
| `direto.md` | Modos proporcionais e checklist de entrega. | Parcial: classificação e checklist abrangem contratos, concorrência, dados e paridade; especialização e revisão independente dependem de capacidades autorizadas pela sessão. |
| `elenco.md` | Seleção e papel dos especialistas. | Parcial: elenco e regras extraídos; escritores e leitores têm despacho isolado testado com Codex simulado, mas a cadeia de fases não está integrada. |
| `executar.md` | Microtasks, operações, reconciliação, limites de voltas e lente. | Parcial: componentes existem; comandos e recuperação ponta a ponta pendentes, inclusive HC-026. |
| `fechar.md` | Revisão humana, evidências e fecho. | Parcial: componentes isolados existem; fecho e certificado não estão integrados. |
| `lentes.md` | Configuração e uso de lentes. | Parcial: módulos de revisão extraídos; comando e fluxo completo ausentes. |
| `planejar.md` | Abertura, planejamento, base do diff e critérios. | Parcial: abertura, rascunho, assinatura opcional e verificações parciais estão ligados à CLI; o ciclo completo não está disponível. |
| `revisar.md` | Gate de múltiplas lentes. | Parcial: gate Codex pode ser executado isoladamente ou registrado em execução; sua chamada pelo laço e o fecho integrado não estão comprovados. |
| `zambot.md` | Gate adversarial, achados e reparo. | Parcial: componentes extraídos; despacho, reparo e fecho não demonstrados no ciclo público. |

Essas classificações não substituem a auditoria por comportamento e testes dos documentos; em particular, orientações específicas do provedor anterior precisam de adaptação ou justificativa explícita.

## Casos da arena histórica em `a10-fatiaD.test.mjs`

O arquivo de origem verifica nove aspectos das referências de modo direto e plano enxuto. Abaixo, “orientação” significa texto disponível na skill, não execução ou prova automatizada do ciclo. Os nomes de modelo e ferramentas do provedor anterior não são requisitos para o Codex.

| Aspecto verificado na origem | Situação no destino |
| --- | --- |
| Estudo proporcional em uma sessão | Orientação de estudo, desenho e implementação na mesma sessão em `hii` e `hii-plan`; a seleção de modelo específica da origem não se aplica diretamente. |
| Requisitos implícitos e contratos publicados | Checklist pede cobertura de situações e preservação de contrato, com identificação de consumidores. Falta comprovar o fluxo completo de planejamento. |
| Revisão de autorização e contrato em rotas | Checklist pede examinar esses pontos e registrar independência; despacho de lentes não está integrado. |
| Evitar alteração não solicitada de contrato público | Checklist pede preservação, salvo solicitação, e análise de compatibilidade. Não é gate automático. |
| Erros, isolamento e dados sensíveis | Checklist cita condições de erro, autorização, isolamento e dados sensíveis em logs, cache e identificadores; falta comprovar a aplicação no ciclo. |
| Cobertura das situações narradas no pedido | Checklist pede relacionar cada situação ao comportamento e à verificação; o motor ainda não valida a cobertura ponta a ponta. |
| Uma sessão para desenhar e implementar | Orientação explícita em `hii` e `hii-plan`; revisão independente só pode ser afirmada quando houver delegação autorizada. |

Os testes originais são literais para as referências e ferramentas do provedor anterior e não foram executados como prova de equivalência Codex. Essas orientações não substituem as capacidades ausentes de HC-066.
