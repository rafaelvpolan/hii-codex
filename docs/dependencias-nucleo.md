# Dependências do núcleo

Auditoria automática da cópia local: referências incluem comentários e não são prova de dependência funcional. Ausência de referência também não prova equivalência.

| Módulo | Estado | Imports locais ausentes no núcleo publicado | Referências para revisão |
| --- | --- | --- | --- |
| `achados.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `aprendizados.mjs` | não extraído | nenhuma | cashbarber |
| `argv.mjs` | não extraído | nenhuma | nenhuma |
| `aval-humano.mjs` | não extraído | medicao.mjs, valvulas.mjs | cashbarber, claude |
| `base.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `cadeia.mjs` | não extraído | modo-execucao.mjs | cashbarber |
| `chave-humana.mjs` | não extraído | nenhuma | claude |
| `comandos-cadeia.mjs` | não extraído | aprendizados.mjs, cadeia.mjs, comandos.mjs, derivados.mjs, faltando.mjs, harness.mjs, medicao-total.mjs, medicao.mjs, modo-execucao.mjs, modo.mjs, pre-checagem.mjs, refino.mjs, vermelho.mjs, workflow-despacho.mjs | nexus, podium |
| `comandos.mjs` | não extraído | aprendizados.mjs, aval-humano.mjs, cadeia.mjs, chave-humana.mjs, custo-por-papel.mjs, decisao.mjs, derivados.mjs, harness.mjs, incremental.mjs, lente-microtask.mjs, medicao.mjs, modo-execucao.mjs, modo.mjs, pre-checagem.mjs, preservacao.mjs, review-pr.mjs, revisao.mjs, valvulas.mjs, vermelho.mjs, workflow-zambot.mjs | cashbarber, claude |
| `conjunto.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `contrato-do-repo.mjs` | extraído; conferir equivalência | nenhuma | claude |
| `contrato.mjs` | extraído; conferir equivalência | nenhuma | podium |
| `contratos.mjs` | extraído; conferir equivalência | nenhuma | cashbarber, claude |
| `custo-por-papel.mjs` | não extraído | medicao.mjs | claude |
| `decisao.mjs` | não extraído | nenhuma | nenhuma |
| `decisoes-do-dono.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `derivados.mjs` | não extraído | pre-checagem.mjs | cashbarber |
| `desenhar.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `despacho.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `dispensa-de-fase.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `escopo-da-entrega.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `esqueleto.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `estado.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `evidencias.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `faltando.mjs` | não extraído | nenhuma | nenhuma |
| `git.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `grafo-do-diff.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `harness.mjs` | não extraído | nenhuma | nenhuma |
| `incremental.mjs` | não extraído | vermelho.mjs | nenhuma |
| `independencia.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `isolamento.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `laco.mjs` | não extraído | comandos-cadeia.mjs, comandos.mjs, harness.mjs, modo-execucao.mjs, modo.mjs | nenhuma |
| `lente-microtask.mjs` | não extraído | harness.mjs | cashbarber, nexus |
| `lotes.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `medicao-total.mjs` | não extraído | custo-por-papel.mjs, medicao.mjs | cashbarber, claude |
| `medicao.mjs` | não extraído | nenhuma | cashbarber, claude |
| `modo-de-trabalho.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `modo-execucao.mjs` | não extraído | nenhuma | nexus |
| `modo.mjs` | não extraído | medicao.mjs | nenhuma |
| `operacoes-de-arquivo.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `perfil.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `pre-checagem.mjs` | não extraído | nenhuma | cashbarber |
| `preservacao.mjs` | não extraído | nenhuma | cashbarber |
| `progresso.mjs` | não extraído | nenhuma | claude |
| `refino.mjs` | não extraído | harness.mjs | nenhuma |
| `requisitos.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `review-pr.mjs` | não extraído | nenhuma | nenhuma |
| `revisao-humana.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `revisao.mjs` | não extraído | harness.mjs | claude, podium |
| `risco.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `sabotagem.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `saida-curta.mjs` | não extraído | nenhuma | nenhuma |
| `texto.mjs` | extraído; conferir equivalência | nenhuma | cashbarber |
| `valvulas.mjs` | não extraído | nenhuma | claude, nexus |
| `veredito.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `vermelho.mjs` | não extraído | cadeia.mjs | cashbarber |
| `vizinhanca.mjs` | extraído; conferir equivalência | nenhuma | nenhuma |
| `workflow-despacho.mjs` | não extraído | nenhuma | nexus, podium |
| `workflow-zambot.mjs` | não extraído | nenhuma | nenhuma |
| `zambot.mjs` | extraído; conferir equivalência | nenhuma | claude |
