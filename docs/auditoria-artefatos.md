# Matriz de artefatos da origem

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02` do hii-claude. Esta matriz enumera todos os arquivos versionados no commit. A [comparação por export](auditoria-exports.md) detalha declarações iguais, diferentes e ausentes; a [classificação dos ausentes](auditoria-exports-ausentes.md) agrupa as lacunas. As linhas de módulos e testes são sincronizadas com as auditorias detalhadas por `python3 tools/sincronizar-matriz.py`; presença, igualdade sintática ou referência textual não comprovam equivalência funcional. Entradas pendentes exigem análise e testes. O verificador compara também todos os caminhos da matriz ao Git limpo no commit fixado e recusa linhas ausentes, extras ou duplicadas. Para verificar os relatórios gerados contra o checkout fixado, execute `python3 tools/verificar-auditorias.py --origem <checkout>`.

Total: 173 arquivos. Caminhos de origem são relativos ao repositório de origem; destinos, a este repositório.

| Origem | Destino identificado | Classificação | Ação |
| --- | --- | --- | --- |
| `.gitignore` | `.gitignore` | Adaptado; parcial | Ignora dependências e arquivos `.env`; estado do motor deve permanecer fora do clone. Verificar dados gerados pelos fluxos integrados antes da publicação. |
| `README.md` | `README.md` | Adaptado; parcial | Documenta CLI de modo, base manual, gate isolado e os limites atuais; teste indicado usa isolamento da suíte (HC-128). Atualizar quando o ciclo for integrado. |
| `hii/DESENVOLVIMENTO.md` | `docs/evidencias-historico.md` | Histórico parcialmente examinado | DEC-01 a DEC-63 foram relacionadas ao porte em [decisões da origem](decisoes-arenas-origem.md), incluindo colisões de identificadores; as pendências DEC-P estão classificadas com suas limitações; validação funcional continua aberta. |
| `hii/ERROS.md` | `ERROS.md` | Histórico classificado parcialmente | Consultar [evidências por entrada](evidencias-historico.md); associações textuais não comprovam cobertura e a validação funcional continua pendente. |
| `hii/README.md` | `docs/auditoria-ciclo.md` | Histórico parcialmente reconciliado | Descreve o porte anterior, garantias e divergências do motor; componentes e ausências atuais estão na auditoria do ciclo, sem presumir que a documentação antiga reflita o Codex. |
| `hii/VERSAO` | — | Metadado histórico | Registra promoção e hashes do laboratório da origem; não atesta versão, conteúdo ou promoção do porte Codex. A auditoria fixa o commit Git da origem. |
| `hii/bin/motor.mjs` | `bin/hii.mjs` | Parcial | A origem integra ciclo e comandos; a CLI Codex oferece `modo`, base manual e gate isolado. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/bin/statusline.mjs` | `motor-core/lib/progresso.mjs` | Interface não portada; dados parciais | A entrada e a renderização são da TUI da origem. Registro e leitura de progresso têm teste isolado; apresentação, contrato de integração com Codex e despacho completo permanecem pendentes. |
| `hii/config/cadeia.json` | `motor-core/config/cadeia.json` | Adaptado; validar | Comparar regras e perfis; presença não comprova equivalência. |
| `hii/config/contrato.json` | `motor-core/lib/contrato-do-repo.mjs` | Adaptado; validação pendente | Regras específicas de repositórios da origem não são padrão genérico; seletor usa AGENTS e regras locais. Herança e recusa de truncamento das instruções obrigatórias testadas (HC-116, HC-117); integração pendente. |
| `hii/config/especialistas.json` | `motor-core/config/especialistas.json` | Adaptado; validar | Comparar regras e perfis; presença não comprova equivalência. |
| `hii/config/especialistas.json.antes` | — | Histórico | Snapshot anterior; comparar quando necessário, sem carregar como configuração ativa. |
| `hii/config/mcp.json` | — | Não aplicável ao runtime Codex | Configuração MCP do provedor anterior; Codex usa perfil próprio e Nexus não é utilizado. |
| `hii/config/perfis.json` | `motor-core/config/perfis.json` | Adaptado; validar | Comparar regras e perfis; presença não comprova equivalência. |
| `hii/config/perfis.json.antes` | — | Histórico | Snapshot anterior; comparar quando necessário, sem carregar como configuração ativa. |
| `hii/config/politica-de-banco.md` | `motor-core/config/politica-de-banco.md` | Adaptado; validar integração | Política genérica enviada no prompt; controle técnico de acesso ao banco permanece pendente (HC-087). |
| `hii/config/precos.json` | `lib/custos.mjs` | Adaptado; validar | Tabela de equivalente da API em código, distinta de faturamento. |
| `hii/config/review-criteria.json` | `motor-core/config/review-criteria.json` | Adaptado; validar | Comparar regras e perfis; presença não comprova equivalência. |
| `hii/docs/base-do-repositorio.md` | `motor-core/lib/base.mjs` | Requisito parcialmente portado | Separação entre regras declaradas e aprendidas existe no núcleo; a CLI oferece relatório e notas manuais; `--payload`, alimentação pelo gate e injeção nos despachos não estão integrados. |
| `hii/docs/cobertura-poliglota.md` | `motor-core/config/perfis.json` | Requisito parcialmente portado | Perfis, despacho e proteção de régua existem; leitura de imports é limitada e linguagens sem leitor devem ficar em série. Validar uso dos perfis e critérios no ciclo. |
| `hii/docs/plano-juizo.md` | — | Proposta não implementada na origem | A própria origem a descreve como proposta futura; não é evidência de funcionalidade existente nem requisito para paridade corrente. |
| `hii/docs/plano-paralelo.md` | `motor-core/lib/isolamento.mjs` | Requisito parcialmente portado | Independência, isolamento e guardas existem isoladamente; confirmação, despacho por onda, integração de conflitos e evidência consolidada ainda não estão ligados à CLI. |
| `hii/lib/achados.mjs` | `motor-core/lib/achados.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `revisao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/aprendizados.mjs` | `motor-core/lib/aprendizados.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `aprendizados-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/argv.mjs` | `motor-core/lib/argv.mjs` | Presente; integração pendente | Igual na sintaxe; referências textuais: `argv-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/aval-humano.mjs` | `motor-core/lib/aval-humano.mjs` | Não publicado | Aval por transcript anterior ausente; autoria e vínculo de autorização Codex precisam de prova. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/base.mjs` | `motor-core/lib/base.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `base-cli.test.mjs`, `nucleo-contratos.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/cadeia.mjs` | `motor-core/lib/cadeia.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `cadeia-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/chave-humana.mjs` | `motor-core/lib/chave-humana.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `aval-codex.test.mjs`, `chave-humana-core.test.mjs`, `desenho-contratos-codex.test.mjs`, `gate-execucao.test.mjs`, `gate-interrupcao-real.test.mjs`, `plano-codex.test.mjs`, `refazer-vermelho-codex.test.mjs`, `tools-obrigatorias-codex.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/comandos-cadeia.mjs` | `motor-core/lib/comandos-cadeia.mjs` | Não publicado | Orquestra fases, despacho, ondas, operações, refino e economia; componentes Codex não estão ligados. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/comandos.mjs` | `motor-core/lib/comandos.mjs` | Não publicado | Orquestra abertura, plano, execução, evidências, gate e fecho; CLI Codex não oferece o ciclo. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/conjunto.mjs` | `motor-core/lib/conjunto.mjs` | Presente; integração pendente | Igual na sintaxe; referências textuais: Nenhum identificado. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/contrato-do-repo.mjs` | `motor-core/lib/contrato-do-repo.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `perfil-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/contrato.mjs` | `motor-core/lib/contrato.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `contrato-historico.test.mjs`, `dispensa-historico.test.mjs`, `requisitos-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/contratos.mjs` | `motor-core/lib/contratos.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `contrato-e261.test.mjs`, `contratos-core.test.mjs`, `preservacao-historico.test.mjs`, `seletores-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/custo-por-papel.mjs` | `motor-core/lib/custo-por-papel.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `custo-por-papel.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/decisao.mjs` | `motor-core/lib/decisao.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `decisao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/decisoes-do-dono.mjs` | `motor-core/lib/decisoes-do-dono.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `decisoes-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/derivados.mjs` | `motor-core/lib/derivados.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `derivados-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/desenhar.mjs` | `motor-core/lib/desenhar.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `desenho-sabotagem.test.mjs`, `historico-desenho.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/despacho.mjs` | `motor-core/lib/despacho.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `despacho-core.test.mjs`, `seletores-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/dispensa-de-fase.mjs` | `motor-core/lib/dispensa-de-fase.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `dispensa-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/escopo-da-entrega.mjs` | `motor-core/lib/escopo-da-entrega.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `escopo-historico.test.mjs`, `nucleo-contratos.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/esqueleto.mjs` | `motor-core/lib/esqueleto.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `base-empilhada-historico.test.mjs`, `perfil-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/estado.mjs` | `motor-core/lib/estado.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `abrir-codex.test.mjs`, `desenho-contratos-codex.test.mjs`, `estado-core.test.mjs`, `gate-cli.test.mjs`, `gate-execucao.test.mjs`, `gate-interrupcao-real.test.mjs`, `plano-codex.test.mjs`, `refazer-vermelho-codex.test.mjs`, `tools-obrigatorias-codex.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/evidencias.mjs` | `motor-core/lib/evidencias.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `escrita-atomica.test.mjs`, `evidencia-core.test.mjs`, `tools-obrigatorias-codex.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/faltando.mjs` | `motor-core/lib/faltando.mjs` | Presente; integração pendente | Igual na sintaxe; referências textuais: `faltando-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/git.mjs` | `motor-core/lib/git.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `ambiente-arena.test.mjs`, `base-empilhada-historico.test.mjs`, `processo-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/grafo-do-diff.mjs` | `motor-core/lib/grafo-do-diff.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `independencia-alias.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/harness.mjs` | `motor-core/lib/harness.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `base-cli.test.mjs`, `harness-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/incremental.mjs` | `motor-core/lib/incremental.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `incremental-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/independencia.mjs` | `motor-core/lib/independencia.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `independencia-alias.test.mjs`, `nucleo-contratos.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/isolamento.mjs` | `motor-core/lib/isolamento.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `isolamento-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/laco.mjs` | `motor-core/lib/laco.mjs` | Não publicado | Controle de voltas, progresso, orçamento e reparos ausente; orçamento Codex precisa de política verificável. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/lente-microtask.mjs` | `motor-core/lib/lente-microtask.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `lente-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/lotes.mjs` | `motor-core/lib/lotes.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `lotes-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/medicao-total.mjs` | `motor-core/lib/medicao-total.mjs` | Parcial | Estimativa Codex de despachos testada; medição total e comandos históricos pendentes. |
| `hii/lib/medicao.mjs` | `motor-core/lib/medicao.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `estimativa-historica.test.mjs`, `medicao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/modo-de-trabalho.mjs` | `motor-core/lib/modo-de-trabalho.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `historico-desenho.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/modo-execucao.mjs` | `motor-core/lib/modo-execucao.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `modo-execucao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/modo.mjs` | `motor-core/lib/modo.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `modo-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/operacoes-de-arquivo.mjs` | `motor-core/lib/operacoes-de-arquivo.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `operacoes-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/perfil.mjs` | `motor-core/lib/perfil.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `escopo-historico.test.mjs`, `perfil-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/pre-checagem.mjs` | `motor-core/lib/pre-checagem.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `historico-pre-checagem.test.mjs`, `pre-checagem-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/preservacao.mjs` | `motor-core/lib/preservacao.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `preservacao-core.test.mjs`, `preservacao-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/progresso.mjs` | `motor-core/lib/progresso.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `progresso-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/refino.mjs` | `motor-core/lib/refino.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `refino-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/requisitos.mjs` | `motor-core/lib/requisitos.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `requisitos-historico.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/review-pr.mjs` | `motor-core/lib/review-pr.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `review-pr-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/revisao-humana.mjs` | `motor-core/lib/revisao-humana.mjs` | Presente; integração pendente | Igual na sintaxe; referências textuais: `nucleo-contratos.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/revisao.mjs` | `motor-core/lib/revisao.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `revisao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/risco.mjs` | `motor-core/lib/risco.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `contrato-e261.test.mjs`, `modo.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/sabotagem.mjs` | `motor-core/lib/sabotagem.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `desenho-sabotagem.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/saida-curta.mjs` | `motor-core/lib/saida-curta.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `review-pr-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/texto.mjs` | `motor-core/lib/texto.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `review-pilha.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/valvulas.mjs` | `motor-core/lib/valvulas.mjs` | Adaptado e testado isoladamente | Integração ao ciclo e fonte de aval Codex pendentes. |
| `hii/lib/veredito.mjs` | `motor-core/lib/veredito.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `veredito-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/vermelho.mjs` | `motor-core/lib/vermelho.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `evidencia-verde-final.test.mjs`, `plano-codex.test.mjs`, `vermelho-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/vizinhanca.mjs` | `motor-core/lib/vizinhanca.mjs` | Presente; integração pendente | Igual na sintaxe; referências textuais: Nenhum identificado. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/lib/workflow-despacho.mjs` | `motor-core/lib/workflow-despacho.mjs` | Não publicado | Transporte anterior ausente; preservar verificações de identidade e write set no despacho Codex, sem Nexus. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/workflow-zambot.mjs` | `motor-core/lib/workflow-zambot.mjs` | Não publicado | Transporte anterior ausente; preservar vínculo do pedido, lotes e resultado no gate Codex, sem Nexus. Ver [auditoria do ciclo](auditoria-ciclo.md). |
| `hii/lib/zambot.mjs` | `motor-core/lib/zambot.mjs` | Presente; integração pendente | Diferente; analisar comportamento; referências textuais: `lotes-core.test.mjs`, `revisao-core.test.mjs`. Ver [comparação](auditoria-modulos.md) e [diferenças analisadas](auditoria-diferencas.md). |
| `hii/test/_skill.mjs` | — | Inventariado; cobertura pendente | Auxiliar; adaptar consumidores. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/a10-fatiaA.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/a10-fatiaB.test.mjs` | — | Inventariado; cobertura pendente | 6 casos E-274, E-281, E-282 e E-283 executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/a10-fatiaC.test.mjs` | — | Inventariado; cobertura pendente | 8 casos E-288 executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`; indicadores: referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/a10-fatiaD.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: —; indicadores: referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/arena-correcao1.test.mjs` | — | Inventariado; cobertura pendente | 2 casos executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/arena-sem-commit.test.mjs` | — | Inventariado; cobertura pendente | 6 casos executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/arena2-r1.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills, referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/autoaprovacao.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/banco-e-leitura-fora.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `workflow-despacho.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/base-empilhada.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/causas-e216.test.mjs` | — | Inventariado; cobertura pendente | 4 casos isolados E-216 e E-239 executados por extração literal; teste de título diverge por HC-107; demais pendentes. Imports locais ausentes: `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/construir-sem-saida-e249.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/contornados-e241-e248.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/convergencia-f4.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao-20261102-g1.test.mjs` | — | Inventariado; cobertura pendente | 7 casos executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao-20261102-g2.test.mjs` | — | Inventariado; cobertura pendente | 10 casos executados; 1 diverge deliberadamente por recusar describe e testes ignorados; demais pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao-20261102-g3.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao-20261102-g4.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao-20261102-g5.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao2-fechamento.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao2-fluxo.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao2-isolamento.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao3.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/correcao4.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/despacho-workflow.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `workflow-despacho.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/eficiencia-lote5.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/erros-pendentes.test.mjs` | — | Inventariado; cobertura pendente | 13 casos executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia02-e255-e260.test.mjs` | — | Inventariado; cobertura pendente | 2 casos E-255 e E-257 executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia03-e261-e264.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia04-e265.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia05-e266.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia05-e267.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia06-e268.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia06-e269.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia08-e273.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia09-e275.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fatia09-e276.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/filho-e-medicao.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/e262-desenhar-passada3.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/e265-desenhar-passada3.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/e265-desenhar-passada4.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/e267-desenhar-passada2.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/e267-desenhar-passada4.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/f4-achados.json` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/fixtures/skill-hii-antes-da-dieta.md` | — | Inventariado; cobertura pendente | Conteúdo não publicado; avaliar uso nos testes. Imports locais ausentes: —; indicadores: Fixture. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/isolamento-da-suite.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lab-1810.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lab-1910.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lab-2010.test.mjs` | — | Inventariado; cobertura pendente | 6 casos executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `aval-humano.mjs`, `workflow-zambot.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lote6.test.mjs` | — | Inventariado; cobertura pendente | 1 caso E-143 executado por extração literal controlada; teste de CLI e demais casos pendentes. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills, referência a fixtures. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lote7.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lote8.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/lote9.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/motor.test.mjs` | — | Inventariado; cobertura pendente | 19 casos de independência, base, lentes e seleção de fases executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `comandos.mjs`; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/pacote-qi-revisao.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/pacote-qi.test.mjs` | — | Inventariado; cobertura pendente | 2 casos E-100 executados por extração literal controlada; demais casos pendentes. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/propagacao-skills.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos-cadeia.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/rechecagem-lote3.test.mjs` | — | Inventariado; cobertura pendente | 1 caso executado por extração literal controlada; demais casos pendentes. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/review-pr-apoio.test.mjs` | — | Inventariado; cobertura pendente | 1 caso de argumentos e válvulas executado por extração literal; fixture E-198 confrontada em teste adaptado; CLI integrada e demais casos pendentes. Imports locais ausentes: —; indicadores: referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/review-pr-rodada.test.mjs` | — | Inventariado; cobertura pendente | 6 casos E-220 e 2 casos E-218 executados por extração literal controlada contra a triagem Codex; rodada e demais casos pendentes. Imports locais ausentes: —; indicadores: referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/revisao-20261102.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `aval-humano.mjs`, `comandos.mjs`; indicadores: mock do provedor anterior. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/revisao-humana.test.mjs` | — | Inventariado; cobertura pendente | Executado no subconjunto controlado; rever integração. Imports locais ausentes: —; indicadores: —. Ver [auditoria dos testes](auditoria-testes.md). |
| `hii/test/sem-aprovacao-de-valor.test.mjs` | — | Inventariado; cobertura pendente | Não executado neste levantamento. Imports locais ausentes: `comandos.mjs`, `laco.mjs`; indicadores: mock do provedor anterior, referência a skills. Ver [auditoria dos testes](auditoria-testes.md). |
| `instalar.sh` | `instalar.sh` | Adaptado; parcial | Testados caminho com espaços, colisão, origem incompleta, falha na preparação e trava de instalação (HC-128); publicação em múltiplos diretórios não é atômica. |
| `skills/hii-plan/SKILL.md` | `skills/hii-plan/SKILL.md` | Adaptado; equivalência pendente | Conferir comandos, referências e capacidade real do ciclo. |
| `skills/hii-plan/references/enxuto.md` | `skills/hii-plan/references/enxuto.md` | Adaptado; validação pendente | Preserva cobertura do pedido, contratos, concorrência e revisão proporcional; autorização e delegação seguem a sessão Codex. Motor e evidência integrada permanecem pendentes. |
| `skills/hii-refinar/SKILL.md` | `skills/hii-refinar/SKILL.md` | Adaptado; ciclo pendente | Validar integração de refino, lente de regressão e certificado. |
| `skills/hii-review-pr/SKILL.md` | `skills/hii-review-pr/SKILL.md` | Adaptado; equivalência pendente | Conferir comandos, referências e capacidade real do ciclo. |
| `skills/hii-review-pr/apoio.mjs` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii-review-pr/pilha.mjs` | `skills/hii-review-pr/pilha.mjs` | Adaptado; equivalência pendente | Leitura em head fixado, análise de imports e CI conservador testados; regras e integração da rodada pendentes (HC-113). |
| `skills/hii-review-pr/references/arquitetura-de-dados.md` | `skills/hii-review-pr/references/arquitetura-de-dados.md` | Adaptado; integração pendente | Referência disponível à skill; ligação à rodada de PR e execução integrada pendentes. |
| `skills/hii-review-pr/references/criterios-da-arena.md` | `skills/hii-review-pr/references/criterios-da-arena.md` | Adaptado; integração pendente | Referência disponível à skill; ligação à rodada de PR e execução integrada pendentes. |
| `skills/hii-review-pr/references/verificacao-local.md` | `skills/hii-review-pr/references/verificacao-local.md` | Adaptado; integração pendente | Referência disponível à skill; ligação à rodada de PR e execução integrada pendentes. |
| `skills/hii-review-pr/rodada.mjs` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii-review-pr/triagem.mjs` | `skills/hii-review-pr/triagem.mjs` | Adaptado; integração pendente | Classificação e perfis Codex testados isoladamente; validar fluxo completo da revisão. |
| `skills/hii-review/SKILL.md` | `skills/hii-review/SKILL.md` | Adaptado; equivalência pendente | Conferir comandos, referências e capacidade real do ciclo. |
| `skills/hii/SKILL.md` | `skills/hii/SKILL.md` | Adaptado; equivalência pendente | Conferir comandos, referências e capacidade real do ciclo. |
| `skills/hii/motor.mjs` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/aprovacao.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/cadeia.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/diagnostico.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/direto.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/elenco.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/executar.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/fechar.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/lentes.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/planejar.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/revisar.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/references/zambot.md` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |
| `skills/hii/statusline.mjs` | — | Não publicado | Portar/adaptar ou justificar descarte de cada comportamento. |

## Histórico de melhorias

Os identificadores abaixo foram encontrados nos títulos do histórico da origem. São índices de acompanhamento, não uma declaração de que cada melhoria foi portada. A [matriz de evidências](evidencias-historico.md) registra associações de testes e os casos verificados; a avaliação individual dos demais permanece pendente.

- E-1: argumentos inválidos e ajuda testados em `argv-core.test.mjs`; comando integrado pendente.
- E-2: encerramento de grupos e contenção por namespace testados em `processo-core.test.mjs`; interrupção do ciclo completo pendente.
- E-3: despacho Codex existe; acompanhamento integrado de processos e TUI não comprovados.
- E-4: ingestão e verificação do write set dependem dos comandos e ciclo ausentes.
- E-5: casos originais de arquivos novos passaram em `revisao-humana.test.mjs`; revisão humana integrada pendente.
- E-6: quatro casos originais de base empilhada passaram; abertura e gate integrados pendentes.
- E-7: casos originais de corte do diff passaram; fingerprint e fluxo de revisão integrados pendentes.
- E-8: dois casos originais de roteamento Itaipu passaram; despacho da cadeia integrado pendente.
- E-9: seis casos originais de escopo, contrato e fingerprint passaram; escopo fixado no ciclo e fecho pendentes.
- E-10: caso original de JSON ilegível passou; consolidação, painel e exceção para risco alto pendentes.
- E-11: aviso de fase sem microtask depende de `comandos.mjs`, ainda ausente.
- E-12: resolução de fase pelo rótulo depende de `comandos-cadeia.mjs`, ainda ausente.
- E-13: criação e despacho de reparos dependem de comandos e ciclo ausentes.
- E-14: quatro casos originais de escopo de comandos passaram; execução de pré-checagem e ingestão integradas pendentes.
- E-15: detecção seletiva de microtasks afetadas depende de comandos e ciclo ausentes.
- E-16: uso exclusivo do elenco Codex na autocorreção depende da integração da revisão e do ciclo.
- E-17: adaptador despacha Codex diretamente, sem usar agentes externos; cadeia de despacho integrada pendente.
- E-18: teste original da árvore do índice passou sem modificar o índice; abertura com base do índice integrada pendente.
- E-19: dois testes originais passaram para contexto e sabotagem com arquivo novo; diff de entrega e gate integrados pendentes.
- E-20: certificação e fecho sem commit dependem dos comandos ainda ausentes.
- E-21: laço e política de reparo dependem de `laco.mjs`, ainda ausente.
- E-22: dois testes originais de condição sem diff e fase Provar passaram; plano e fecho integrados pendentes.
- E-23: derivação de critérios e ausência de binário têm componentes isolados; rederivação e aviso do diff no ciclo pendentes.
- E-24: seleção da base de perfil e contrato depende de `comandos.mjs`, ainda ausente.
- E-25: skill principal usa localização configurada para Codex; comandos históricos e integração de abertura pendentes.
- E-26: teste original do índice racy passou para árvore de trabalho; uso integrado no fingerprint e certificação pendente.
- E-27: adaptador usa sandbox e ignora configuração do usuário; isolamento completo de ferramentas e conectores não comprovado.
- E-28: listas de ferramentas do provedor anterior não se traduzem diretamente; controle equivalente no Codex não comprovado.
- E-29: Codex não fornece a lista de ferramentas inicial como na origem; verificação equivalente não comprovada.
- E-30: adaptador recusa teto em dólares que não consegue impor; limitação e orçamento do ciclo pendentes.
- E-31: prompt põe diff antes da dimensão, mas aquecimento compartilhado de cache não é garantido pelo adaptador Codex.
- E-32: uso e turnos Codex têm testes; campos específicos do provedor anterior e registro integrado não comprovados.
- E-33: registro do adaptador conserva uso e equivalente estimado nos testes; cobrança real e ingestão no ciclo pendentes.
- E-34: leitura de sessões Codex e uso têm testes; custo da sessão condutora e relatório integrado pendentes.
- E-35: tabela e cálculo de equivalente da API Codex testados; não representam cobrança da assinatura nem estimativa integrada completa.
- E-36: schema e veredito estruturado têm componentes testados; despacho e gate integrados pendentes.
- E-37: comando de passo depende de `comandos-cadeia.mjs`, ainda ausente.
- E-38: identificação e leitura de sessões Codex têm testes; descoberta completa em subpastas e Windows/WSL pendente.
- E-39: certificação integral da árvore da arena e comparação de escopo dependem do fecho integrado ausente.
- E-40: critérios derivados existem no núcleo; rederivação independente e fecho integrados pendentes.
- E-41: reavaliação de Blindar após reparo depende dos comandos e ciclo ausentes.
- E-42: verificação de HEAD no fecho da arena depende dos comandos e ciclo ausentes.
- E-43: árvore do índice existe e caso normal original passou; falha de cópia e abertura integrada pendentes.
- E-44: critério obrigatório sem binário é tratado no núcleo; evidência e fecho integrados pendentes.
- E-45: garantia de que árvore medida é a certificada depende do gate e fecho integrados ausentes.
- E-46: código de saída do laço depende de `laco.mjs`, ainda ausente.
- E-47: teste original com atributos Git e configuração de diff passou no núcleo; gate integrado pendente.
- E-48: teste original de exclusão e renomeação de régua passou no núcleo; fecho integrado pendente.
- E-49: cópia e contexto têm testes parciais; derivados, fecho e demais arestas integradas pendentes.
- E-50: adaptador usa `--ignore-user-config`; isolamento de hooks e plugins não foi comprovado no ciclo.
- E-51: seleção de AGENTS e prioridade de instruções testadas; entrega do contrato a todos os despachos e ciclo pendentes (HC-116, HC-117).
- E-52: configuração MCP específica da origem não foi portada; política de banco no prompt existe, controle técnico e integração pendentes.
- E-53: restrição fina de ferramentas do provedor anterior não tem equivalente comprovado no adaptador Codex.
- E-54: escopo de especialistas locais limitado pelo elenco confiável, incluindo IDs novos, com teste isolado; ciclo integrado pendente (HC-119).
- E-55: permissões restritas por skill do provedor anterior não têm equivalente comprovado no Codex.
- E-56: schema e validação de veredito existem; equivalência completa e despacho integrado pendentes.
- E-57: limites de estimativa têm testes isolados; teto em dólares não é imponível pelo adaptador e laço integrado está ausente.
- E-58: registro de negação e motivo equivalente no Codex não foi comprovado.
- E-59: classificação de válvulas testada em `valvulas-core.test.mjs`; certificado integrado pendente.
- E-60: base fixada tem componentes e testes de pilha; abertura e gate integrados pendentes.
- E-61: sessões Codex e métricas desconhecidas têm testes; janela completa e custo da sessão condutora integrados pendentes.
- E-62: identificação de trabalho manual depende de `comandos-cadeia.mjs`, ainda ausente.
- E-63: deduplicação de custo na ingestão de lentes depende do fluxo integrado ausente.
- E-64: persistência do gasto antes da validação do veredito depende do comando e do ciclo ausentes.
- E-65: teste original do runner ausente passou: evidência inconclusiva; fecho integrado pendente.
- E-66: separação de binários existe em `evidencias.mjs`; comportamento completo no prompt do gate pendente.
- E-67: seleção de arquivos citados para reparo depende de `comandos.mjs`, ainda ausente.
- E-68: preservação da razão no redespacho depende do fluxo de veredito e reparo integrado.
- E-69: aviso de arquivos fora do previsto depende dos comandos e fecho da arena ainda ausentes.
- E-70: verificação antecipada do fecho depende de `comandos.mjs`, ainda ausente.
- E-71: código de saída sem certificado depende da CLI e do laço integrados ausentes.
- E-72: componentes de prova vermelho/verde existem e têm testes parciais; ordem, redespacho e fecho integrados pendentes.
- E-73: teste de `node --test` filho com contexto herdado passou em `processo-core.test.mjs`; evidências integradas pendentes.
- E-74: itens do provedor anterior foram parcialmente adaptados; modelo, custo e schema no ciclo integrado pendentes.
- E-75: classificação de válvulas testada; certificado integrado ausente.
- E-76: lentes aceitam raiz de regras separada; escolha confiável da raiz no fluxo de PR ainda não está integrada.
- E-77: registro de avisos tem componente de medição; equivalência de hooks e negações no Codex não comprovada.
- E-78: documentação de MCP da origem não se aplica diretamente; acesso técnico ao banco no Codex não comprovado.
- E-79: bloqueio antecipado de gate e laço depende de `laco.mjs` e comandos ausentes.
- E-80: motivo do reparo após falha verde depende de `laco.mjs` e comandos ausentes.
- E-81: prova do vermelho no passo e restrição da onda dependem de comandos e ciclo ausentes.
- E-82: despacho sem resultado continua com custo desconhecido; recuperação por transcript Codex não comprovada.
- E-83: política de banco no prompt existe; controle técnico de leitura e bloqueio para PR de terceiro não comprovados.
- E-84: teste original distingue falha de asserção e falha só de import; registro em diário e certificado integrados pendentes.
- E-85: montagem da cadeia existe; contagem do texto no pedido integrado não comprovada.
- E-86: códigos de saída da CLI para recusa do vermelho dependem dos comandos ausentes.
- E-87: motivo de recusa no comando proxima depende dos comandos ausentes.
- E-88: o adaptador usa sessão efêmera; persistência de transcript e medição equivalente da origem não estão comprovadas.
- E-89: teste original de normalização passou; prova verde após alteração e integração pendentes.
- E-90: refazer em árvore descartável tem teste; comando e reutilização da prova integrados pendentes.
- E-91: consolidação e recusa por cobertura incompleta têm testes; divisão e gate integrados pendentes.
- E-92: fator de timeout existe; testes de comportamento no fluxo de evidências e integração pendentes.
- E-93: regra histórica de execução em primeiro plano e sem lembrete não está reproduzida explicitamente na skill; fluxo integrado pendente.
- E-94: critério de testes em português e controle de lint testados; ciclo de prova pendente.
- E-95: reprova e reaproveitamento de vermelho após reconciliação dependem de comandos e ciclo ausentes.
- E-96: retenção de válvulas entre etapas testada isoladamente; certificado e ciclo integrados pendentes.
- E-97: assinatura de aval e vínculo à árvore têm testes; autoria humana e integração da CLI não comprovadas.
- E-98: decisão CONDITIONAL com classe de correção tem testes isolados; reparo e fecho integrados pendentes.
- E-99: lente de microtask existe no núcleo; gatilho, despacho e reparo integrados pendentes.
- E-100: dois casos originais de grafo e agrupamento passaram no núcleo; revisão de costura e gate integrados pendentes.
- E-101: detecção de riscos e tabelas tem testes parciais; plano integrado e cobertura de cenários pendentes.
- E-102: isolamento de aprendizados por repositório testado; promoção no gate e ciclo pendentes.
- E-103: prompts incluem orientação sobre fonte da biblioteca e perfis Codex; pesquisa e esforço no ciclo pendentes.
- E-104: componentes de conjunto e lente existem; comandos, passo e apresentação integrada pendentes.
- E-105: leitores JSONC preservam strings e rejeitam comentários incompletos em testes; integração de aliases pendente (HC-120).
- E-106: detecção de risco tem testes parciais; exclusão completa de texto do motor e ciclo pendentes.
- E-107: gate liberado e estado HALTED dependem de comandos e ciclo ausentes.
- E-108: assinatura de aval tem teste; prova de autoria humana e substituição de transcript não comprovadas.
- E-109: identificação e tratamento de sessão Codex têm testes parciais; equivalência de comandos enfileirados e Windows/WSL não comprovada.
- E-110: registro de válvulas entre etapas testado; todos os pontos de comando e certificado integrados pendentes.
- E-111: revisão repetida de lente e autorização humana dependem dos comandos e ciclo ausentes.
- E-112: teste original de normalização e identificação de classes passou; ingestão e reparo integrados pendentes.
- E-113: determinação de leitura pelo elenco no plano incompleto depende de `comandos.mjs`, ainda ausente.
- E-114: promoção exige evidência estruturada em componentes testados; veredito manual e ciclo integrados pendentes.
- E-115: isolamento de aprendizados tem testes parciais; namespace real da arena e integração pendentes.
- E-116: montagem de árvore descartável existe; inclusão de helper na prova integrada pendente.
- E-117: adaptador recusa teto em dólares não imponível; teto da lente e laço integrados pendentes.
- E-118: quatro testes originais de risco e contexto passaram; execução da lente de microtask integrada pendente.
- E-119: dois testes originais passaram; divergência deliberada: `describe` e testes ignorados não contam como prova (`requisitos-historico.test.mjs`); ciclo pendente.
- E-120: árvore isolada tem controles de caminho; exclusão do código de produção na reabertura integrada pendente.
- E-121: assinatura Ed25519 vinculada à execução e árvore tem teste; chave na abertura, autoria e certificado integrados pendentes.
- E-122: skills e referências foram parcialmente adaptadas; comparação completa de regras e propagação automática pendentes.
- E-123: prompt de refino tem garantias testadas; aprendizados e lente posterior no fluxo integrado pendentes.
- E-124: componentes de lotes e conjunto existem; revisão de PR integrada pendente.
- E-125: interpretação de autorização humana citada ou negada não foi portada; aval Codex integrado pendente.
- E-126: cadeia de transcript e identificação de fala humana da origem não foram portadas; aval Codex integrado pendente.
- E-127: teste original de referências benignas e achado real passou; fecho integrado pendente.
- E-128: interpretação de negação e autorização humana da origem não foi portada; aval Codex integrado pendente.
- E-129: regras de correção constam dos prompts e skills; equivalência e sincronização completas pendentes.
- E-130: assinatura vinculada à execução e árvore tem teste; identidade da sessão condutora e prova de autoria não estão integradas.
- E-131: destino individual dos achados no certificado depende de comandos e fecho ausentes.
- E-132: timeout por esforço e precedência testados, inclusive pelo teste original; redespacho parcial e ciclo pendentes (HC-121).
- E-133: funções de achados existem; persistência e reaplicação de decisão humana no ciclo pendentes.
- E-134: componentes incrementais existem; política de convergência e gate integrados pendentes.
- E-135: componentes de achados existem; decisão individual e preservação por família no ciclo pendentes.
- E-136: lotes incrementais existem; reexecução seletiva das lentes integrada pendente.
- E-137: perfis de lentes Codex configurados e selecionáveis; despacho de todas as lentes integrado pendente.
- E-138: componente Desenhar e teto existem; número de passadas no fluxo integrado pendente.
- E-139: sequência de aval, gate e reparo depende do laço ausente; autoria humana não comprovada.
- E-140: custo por papel tem componente e testes; sessão condutora e certificado integrados pendentes.
- E-141: reparo automático por especialista depende dos comandos e laço ausentes.
- E-142: leitura de sessões Codex existe; sessão condutora e custo total da arena integrados pendentes.
- E-143: teste original de resumo preserva sinais e próximo passo; teste da CLI e armazenamento integral pendentes.
- E-144: lentes por dimensão existem; preservação de revisão de segurança após microtask integrada pendente.
- E-145: teto do Desenhar tem componente e teste parcial; parada e aval no ciclo integrado pendentes.
- E-146: estimativa por perfis tem componentes; cálculo completo por lente e ciclo pendentes.
- E-147: reprova verde e reparo no laço dependem de comandos e laço ausentes.
- E-148: resumo de saída tem componente e teste parcial; resultado final do laço integrado pendente.
- E-149: três testes originais de seleção de especialista conforme dependências de front passaram; despacho integrado pendente.
- E-150: vínculo entre fingerprint do aval e certificado depende de fecho integrado ausente.
- E-151: teste original de garantia da base pelo título passou; validação da garantia no ciclo pendente.
- E-152: preservação da primeira abertura pela revisão depende de comandos e estado integrado.
- E-153: autorização do laço junto ao plano e prova humana dependem de comandos e laço ausentes.
- E-154: orientação de reabertura de microtask depende dos comandos ausentes.
- E-155: ordem de gate e aval no comando passo depende de `comandos-cadeia.mjs`, ainda ausente.
- E-156: redespacho após erro de API depende de comandos e laço ausentes.
- E-157: pré-checagem e lint de testes existem; atribuição ao write set e ciclo integrados pendentes.
- E-158: reauditoria de Blindar depende de comandos e laço ausentes.
- E-159: componente de vermelho entre revisões existe; reabertura e prova no ciclo integrado pendentes.
- E-160: contratos e consumidores têm testes parciais; detecção completa e plano integrado pendentes.
- E-161: contrato e consumidor local têm testes; leitura de checkout externo e integração da arena pendentes.
- E-162: busca de valores e dependências existe; conferência integrada com árvore e base pendente.
- E-163: estado e decisões de achados existem; cancelamento do reparo aceito depende do ciclo ausente.
- E-164: política de banco é incluída no prompt; limite técnico de consulta não é imposto pelo adaptador (HC-087).
- E-165: diagnóstico de caminho externo e correspondência exata testado isoladamente; planejamento integrado pendente (HC-102).
- E-166: seleção de responsável pelo reparo de teste depende de comandos e laço ausentes.
- E-167: adaptador recusa diretórios adicionais de leitura; equivalência para checkout irmão ainda não disponível.
- E-168: detecção de consumidores e filtros de biblioteca têm testes parciais; integração de contrato pendente.
- E-169: componentes de Desenhar existem; bloqueio e emenda de reparo dependem de comandos e laço ausentes.
- E-170: checagens de escopo existem; bloqueio imediato e reparo fora do escopo integrados pendentes.
- E-171: leitor de árvore e verificação de valores existem; arquivo novo e limites de literal precisam de teste integrado.
- E-172: reversão e decisões por achado têm componentes; checkpoint e ciclo integrados pendentes.
- E-173: leitores JSONC preservam aliases e strings em testes; resolução completa de tsconfig e ciclo pendentes (HC-120).
- E-174: dois testes originais de nomes de biblioteca e gatilho textual passaram; integração de planejamento pendente.
- E-175: sessões Codex têm componentes; descoberta em caminhos symlink e Windows/WSL não comprovada.
- E-176: dois testes originais do conteúdo do pedido do Desenhar passaram; despacho integrado pendente.
- E-177: teste original identifica auxiliar de teste e o exclui da prova; fecho integrado pendente.
- E-178: tipo de agente do provedor anterior não se aplica diretamente; despacho Codex e gate integrado pendentes.
- E-179: superação de tentativa interrompida depende de comandos e estado integrado.
- E-180: teste original de lote aprovado sem falso achado passou; consolidação integrada pendente.
- E-181: dois testes originais de produtor em arquivo de contrato e exclusão de união de tipos passaram; ciclo pendente.
- E-182: dois testes originais de identificadores de runtime e consumidor somente de teste passaram; ciclo pendente.
- E-183: teste original de arquivos previstos na raiz passou; fecho da microtask integrado pendente.
- E-184: dois testes originais de valores booleanos e numéricos passaram; conferência no ciclo pendente.
- E-185: cobertura de fase pelo especialista do despacho depende de comandos e fecho integrados.
- E-186: estado usa MOTOR_HOME ou XDG_STATE_HOME/home; isolamento entre instalações e ciclo completo ainda precisam ser conferidos.
- E-187: funções para repositório sem origem existem; seleção de base na abertura e gate integrados pendentes.
- E-188: MCP específico não foi portado; controle técnico de conectores e integração do despacho não comprovados.
- E-189: teto de Desenhar e recusa sem decisão verificável têm componentes; autoaprovação e CLI integradas pendentes.
- E-190: mensagem de passadas do Desenhar depende de `comandos-cadeia.mjs`, ainda ausente.
- E-191: estimativa histórica de despachos tem testes parciais; condução, passadas e gasto total integrados pendentes.
- E-192: interpretação de permalink e escolha de PR em mensagem não foi portada; rodada de revisão de PR pendente.
- E-193: referência recomenda dependências do head e CI correspondente; comparação automática das dependências e rodada de PR pendentes.
- E-194: referência orienta seguir gerenciador e lockfile do repositório; validação automatizada do ambiente pendente.
- E-195: pedido grande via stdin testado no adaptador; preparação integrada de lentes do PR pendente (HC-111).
- E-196: triagem tem testes isolados de texto e front; classificação completa no fluxo de PR pendente.
- E-197: aprovações antigas e no head são informativas e testadas; consulta remota e portão integrado pendentes.
- E-198: verificação local de âncora existe; plano e publicação de uma única review não foram integrados.
- E-199: conferência de correção em outro PR e dependência de merge não foi portada ao fluxo.
- E-200: análise de pilhas paralelas e merge semântico não foi portada ao fluxo.
- E-201: lentes ausentes impedem aprovação em teste isolado; retry e relatório de PR integrados pendentes.
- E-202: extração de resultados e tentativas da rodada de PR não foi portada; Codex usa seu próprio formato de eventos.
- E-203: referência de verificação local descreve prova por mutação em árvore descartável; execução integrada pendente.
- E-204: separação entre plano e publicação e rechecagem remota antes do POST não foi portada.
- E-205: histórico da origem permanece referenciado e não é sobrescrito; reconciliação completa de entradas locais pendente.
- E-206: suíte isola diretórios e variáveis em execução controlada; contenção de rede e execução direta exigem verificações próprias.
- E-207: seleção de fase e risco têm testes parciais; cobertura de Blindar e plano integrados pendentes.
- E-208: cobertura de fase por microtask e comportamento do comando passo dependem de comandos ausentes.
- E-209: cenários adaptados de texto visual e superfície de contrato verificados; planejamento integrado pendente.
- E-210: extração de regras de lint e histórico testada; persistência e redespacho no ciclo pendentes.
- E-211: sessões Codex têm leitor próprio; descoberta e custo da sessão condutora Windows/WSL não comprovados.
- E-212: teto de autorização por revisão e contabilidade do ciclo dependem de comandos e laço ausentes.
- E-213: validação local de head existe; obtenção remota e guarda durante revisão de PR não estão integradas (HC-109).
- E-214: reconhecimento de autorização humana e comando assumir dependem de aval e comandos integrados ausentes.
- E-215: cobertura de fases por microtasks no fecho depende dos comandos ausentes.
- E-216: seis correções classificadas em [auditoria E-216](auditoria-e216.md); freio e progresso passaram em testes originais isolados, ciclo e arena pendentes.
- E-217: CLI de execução e autorização do plano ainda não estão integradas; não há despacho automático completo.
- E-218: triagem proporcional e seleção de lentes têm testes isolados; guarda de rodada, pilhas e execução integradas pendentes.
- E-219: extração de linhas do Desenhar existe; registro e apresentação completa pelo comando de despacho pendentes.
- E-220: casos de negação, ícones e opções de retry testados isoladamente; demais cenários e rodada de PR pendentes.
- E-221: análise compacta de pilhas paralelas, busca em lote e cache da rodada não foram portados.
- E-222: fallback Git com merge-base e head informado tem teste; consulta remota e rodada de PR pendentes (HC-112).
- E-223: tratamento de cabeçalhos e comentários do template tem teste isolado; rodada de PR pendente.
- E-224: ciclo de criação e limpeza segura de refs de revisão não foi portado.
- E-225: fallback com detecção de renomeação e numstat estrito testado em Git real; integração à API e rodada de PR pendentes (HC-112).
- E-226: casamento por nome e exclusão de teste removido testados; demais cenários e integração da rodada pendentes (HC-115).
- E-227: análise de imports, head fixo, ordem da pilha e CI conservador testados parcialmente; parser sintático, ordem e remoções testados; resolução, evidência suficiente e rodada integrada pendentes (HC-113 a HC-115).
- E-228: alias com til da origem não existe na skill Codex; utilitário de apoio e comandos equivalentes ainda não foram portados.
- E-229: adaptador Codex envia pedido completo via stdin, sem limite de argumentos; teste grande e interrupção cobertos (`test/codex.test.mjs`, HC-111). Montagem da rodada de PR ainda pendente.
- E-230: referência orienta `git show` no head; teste Git real lê o commit apesar de alteração local. Busca remota e rodada de PR pendentes.
- E-231: validação local de âncora no lado novo do diff, conteúdo e head recebido testada em `test/ancoras-pr.test.mjs`; obtenção autenticada, rechecagem remota e integração à rodada pendentes (HC-109).
- E-232: regra adicionada aos prompts e à skill; extração de classe e gravidade testada, integração pendente (HC-108).
- E-233: recusa sem despacho depende dos comandos e laço ainda ausentes; não comprovada.
- E-234: componentes de desenho e classificação existem com testes isolados; política integrada e correção automática pendentes.
- E-235: comando de recomendação determinística publicado e testado; integração de modo ao ciclo pendente.
- E-236: skill principal e referência condensadas; comparação completa de regras e carregamento sob demanda pendentes.
- E-237: contornado por relatório na origem; destino ainda não integra registro de achados à arena isolada.
- E-238: nomes genéricos e controles de domínio testados; detector heurístico e plano integrado pendentes.
- E-239: diferenças de comando, descrição e título testadas no núcleo; revisão de plano integrada pendente (HC-107).
- E-240: contornado na origem; autoria e registro de fala Codex ainda não implementados (HC-002).
- E-241: opções literais e leituras homônimas testadas; detector continua heurístico e ciclo pendente (HC-106).
- E-242: parser testado e exemplos bloqueados; autorização e ciclo pendentes (HC-100).
- E-243: seleção por nome de teste de integração verificada na configuração; despacho integrado pendente.
- E-244: contagem de tabelas e limite testados no núcleo; leitura e ciclo integrados pendentes.
- E-245: detecção e sugestão com caminhos literais testadas; leitura externa e despacho integrado pendentes (HC-105).
- E-246: alcance por regex posicional testado; prova integrada pendente.
- E-247: configuração explícita ou implícita não interpretável é inconclusiva; prova integrada e evidência por teste pendentes (HC-103 e HC-104).
- E-248: rotas e caminhos externos testados; falso negativo por sufixo corrigido (HC-102), integração pendente.
- E-249: diagnóstico relativo e por alias testado; proteção de links observados corrigida; integração ao plano pendente (HC-098).
- E-250: estimativa histórica parcial de despachos testada; condutor, verificações, gate e ciclo pendentes.
- E-251: pedido consta como pendente na origem; pausa retomável em fronteiras ainda ausente no destino.
- E-252: pedido consta como pendente na origem; sincronização autorizada de base de conhecimento e associação ao contrato ainda ausentes.
- E-253: prompt distingue retorno anterior sem diff; aprovação sem despacho depende de comandos ausentes.
- E-254: prompt com próximas microtasks e descarte de retorno sem diff testado; seleção e fluxo integrados pendentes (HC-123).
- E-255: distinção entre produtor e consumidor e card de tarefa testada; validação do plano integrado pendente.
- E-256: substituição identificada e justificativa não vazia testadas; plano e fecho integrados pendentes (HC-097).
- E-257: caminhos citados, justificativa de corridas e declaração preexistente testados; plano integrado pendente.
- E-258: preservação proporcional e tentativa posterior inconclusiva testadas no núcleo; revisão de plano integrada pendente (HC-095).
- E-259: teto e recusa de registro sem marcador verificados isoladamente; prova de autoria e integração do plano pendentes (HC-096).
- E-260: equivalência de comando e exceção registrada testadas no núcleo; integração ao plano e ao fecho pendente (HC-093).
- E-261: casos de membro lido/escrito, literal e DTO de saída testados; integração do plano pendente (HC-092).
- E-262: fixture verificada em teste original E-265; restante e ciclo pendentes.
- E-263: timeout e contenção solicitados são propagados pela lente (HC-123); registro separado de autorização e laço pendentes.
- E-264: funções de trava existem; recusa de tentativas interrompidas, reconciliação e uso integrado do laço pendentes.
- E-265: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-266: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-267: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-268: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-269: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-270: cenários adaptados de seleção e contrato verificados; ciclo pendente.
- E-271: cenários adaptados de preservação e reparo testados; ciclo pendente.
- E-272: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-273: validação depende de comandos do ciclo ainda não publicados.
- E-274: teto e corte testados; perfil inválido é recusado deliberadamente (HC-077); ciclo pendente.
- E-275: teste original associado passou no núcleo público; integração do ciclo pendente.
- E-276: validação depende de comandos do ciclo ainda não publicados.
- E-278: identificação de ramo ancestral empilhado testada em Git real; aviso, reabertura e comando integrados pendentes.
- E-279: seleção de critérios por arquivo e área testada; opções e rascunho do comando integrado pendentes.
- E-280: casos de classificação verificados; integração do ciclo pendente.
- E-281: validação e filtragem de fases testadas; fecho integrado pendente.
- E-282: escopo testado com regra mais estrita para arquivos e binário; ciclo pendente.
- E-283: fontes e ausência de fala testadas; autoria Codex e ciclo pendentes.
- E-284: sessão sem registros retorna custo desconhecido e não zero em teste; custo faturado, relógio total e atribuição da tarefa integrada pendentes.
- E-285: orientação de oráculo real verificada no checklist, revisão e pedido da lente de dados; execução de oráculos e ciclo integrados pendentes (HC-110).
- E-286: casos de negação verificados; integração do ciclo pendente.
- E-287: instalação e comando de modo verificados em caminho com espaços; demais comandos da origem ainda não estão disponíveis.
- E-288: cenários de requisitos e evidência ausente testados; demais cenários e ciclo pendentes.
- E-289: instabilidade da suíte da origem permanece sem causa comprovada; suíte Codex usa runner isolado, mas não há prova de eliminação da flutuação.

Entradas históricas distintas encontradas: 288. Identificadores ausentes não foram inferidos.
