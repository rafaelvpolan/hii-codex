# Auditoria das skills

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Esta comparação examina os fluxos e arquivos, não certifica execução. Instruções e nomes particulares da instalação de origem devem ser generalizados para o repositório-alvo e para o Codex.

| Skill da origem | Destino | Comportamento observado e lacunas |
| --- | --- | --- |
| `hii` | `skills/hii/SKILL.md` | A origem orienta ciclo com abertura, plano, fases, despacho, revisão, aval, evidências e fecho, além de referências por etapa. O destino classifica risco, fornece checklist e descreve o fluxo parcial real em `skills/hii/references/execucao-codex.md` (HC-209); `bin/hii.mjs` oferece abertura, rascunho, assinatura, despacho isolado, revisão de microtask e gate, além de `modo` e base manual. A CLI também expõe diagnóstico e fecho por cobertura, gate final e aval por chave; o laço e o certificado completos não estão integrados. |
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
| `cadeia.md` | Seleção e execução de fases. | Parcial: `fases --execucao` diagnostica candidatas e o fecho registra cobertura das fases aplicáveis; não prova conclusão semântica nem integra o laço completo. |
| `diagnostico.md` | Diagnóstico de estados e próximos comandos. | Ausente como fluxo: a CLI publicada não oferece os comandos citados. |
| `direto.md` | Modos proporcionais e checklist de entrega. | Parcial: classificação e checklist abrangem contratos, concorrência, dados e paridade; especialização e revisão independente dependem de capacidades autorizadas pela sessão. |
| `elenco.md` | Seleção e papel dos especialistas. | Parcial: elenco e regras extraídos; escritores e leitores têm despacho isolado testado com Codex simulado, mas a cadeia de fases não está integrada. |
| `executar.md` | Microtasks, operações, reconciliação, limites de voltas e lente. | Parcial: componentes existem; comandos e recuperação ponta a ponta pendentes, inclusive HC-026. |
| `fechar.md` | Revisão humana, evidências e fecho. | Parcial: fecho por cobertura, gate final e aval por chave estão disponíveis e testados com Codex simulado; certificado e autoria humana verificável não estão integrados. |
| `lentes.md` | Configuração e uso de lentes. | Parcial: módulos de revisão extraídos; comando e fluxo completo ausentes. |
| `planejar.md` | Abertura, planejamento, base do diff e critérios. | Parcial: abertura, rascunho, assinatura opcional e verificações parciais estão ligados à CLI; o ciclo completo não está disponível. |
| `revisar.md` | Gate de múltiplas lentes. | Parcial: gate Codex pode ser executado isoladamente ou registrado na execução como preliminar ou final; sua chamada pelo laço não está integrada. |
| `zambot.md` | Gate adversarial, achados e reparo. | Parcial: componentes extraídos; despacho, reparo e fecho não demonstrados no ciclo público. |

Essas classificações não substituem a auditoria por comportamento e testes dos documentos; em particular, orientações específicas do provedor anterior precisam de adaptação ou justificativa explícita.

## Casos da arena histórica em `a10-fatiaD.test.mjs`

O arquivo de origem verifica nove aspectos das referências de modo direto e plano enxuto. Na comparação adicional do checklist, os itens sobre valor fixado pelo pedido, fonte de configuração, erro por condição e ausência de efeitos quando há negação foram explicitados nas referências Codex (HC-225). Abaixo, “orientação” significa texto disponível na skill, não execução ou prova automatizada do ciclo. Os nomes de modelo e ferramentas do provedor anterior não são requisitos para o Codex.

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

## Pontos das referências conferidos no porte

As referências abaixo foram comparadas ao conteúdo e aos comandos publicados. Uma orientação textual não prova que a execução ocorreu.

| Origem | Evidência e lacuna no Codex |
| --- | --- |
| [Aprovação e autoria](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/aprovacao.md#L5) | A [referência Codex](../skills/hii/references/execucao-codex.md) distingue posse de chave de autoria; não há autenticação de fala humana equivalente. |
| [Aprovação do laço](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/aprovacao.md#L77) | Não existe executor `rodar` integrado nem teto faturado verificável. |
| [Cadeia de fases](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/cadeia.md#L5) | `fases --execucao` mostra candidatas; `concluir-execucao` verifica cobertura por registros e dispensa assinada, sem comprovar conclusão semântica. |
| [Diagnóstico](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/diagnostico.md#L5) | Há consultas de rascunho, fases, evidências e gate; painel consolidado e comandos históricos faltam. |
| [Checklist de entrega](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/direto.md#L60) | O [checklist Codex](../skills/hii/references.md) cobre pedido, contratos, concorrência, autorização, testes e paridade; aplicação depende da sessão. |
| [Elenco](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/elenco.md#L1) | O elenco Codex é carregado no despacho; configuração de fase e ferramentas não é prova de equivalência de autorização. |
| [Execução por microtasks](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L5) | A referência Codex descreve proposta isolada, integração, revisão, checkpoint e fecho por cobertura; o ciclo automático e a conclusão semântica permanecem pendentes. |
| [Mover e apagar pelo motor](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L57) | Operações existem em componente testado; leitura do pedido e aplicação automática no ciclo Codex não estão integradas. |
| [Freio de voltas](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L73) | Política isolada foi testada; falta executor que a aplique. |
| [Reparo e lente](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L85) | O reparo limitado de microtask e a revisão existem; fila geral de reparos e lente histórica por fase faltam. |
| [Modo de medição](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L149) | Não há prova de igualdade de isolamento ou custo com outro motor; a arena ainda não concluiu comparações. |
| [Workflow anterior](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/executar.md#L162) | Transporte anterior não foi portado; despacho usa Codex CLI e não demonstra autorização equivalente por ferramenta. |
| [Revisão humana e fecho](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/fechar.md#L5) | Assinatura por chave não comprova autoria; evidência, fecho por cobertura e gate final estão disponíveis, sem emissão de certificado. |
| [Lentes de revisão](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/lentes.md#L1) | O núcleo contém critérios e gate em lotes; rodada histórica de múltiplas lentes e fecho não estão integrados. |
| [Base e planejamento](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/planejar.md#L31) | Abertura fixa commit ou índice; rascunho e assinatura existem; revisão posterior de plano e reabertura faltam. |
| [Ondas](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/planejar.md#L144) | Componentes isolados existem; despacho paralelo e integração de ondas não estão ligados à CLI. |
| [Validadores](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/planejar.md#L162) | Coleta deriva validadores do diff e bloqueia omissões; catálogo, semântica das configurações e fecho integral têm limites. |
| [Contrato no payload](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/planejar.md#L183) | Instruções do repositório e tabelas são enviadas no despacho; contrato histórico completo do consumidor permanece parcial. |
| [Preservação em revisão de plano](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/planejar.md#L211) | Funções de preservação têm testes; revisão de plano e propagação de decisões não estão integradas. |
| [Gate de lentes](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/revisar.md#L5) | Gate preliminar examina lotes e exige cobertura; não demonstra ciclo completo de lentes. |
| [Gate adversarial](https://github.com/rafaelvpolan/hii-claude/blob/672ac32d95e80ba474f52c12bad2ac536bf07c02/skills/hii/references/zambot.md#L5) | Gate é vinculado ao diff e às evidências; aval por chave está disponível após gate vigente. Reparo geral e certificado permanecem pendentes. |

O instalador confere as referências e auxiliares atualmente citados antes da publicação (HC-218); alterações futuras exigem atualizar a lista de recursos.
