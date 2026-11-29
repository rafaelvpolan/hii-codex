# Análise das diferenças de módulos

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Foram comparados os módulos normalizados sem comentários. As evidências abaixo cobrem apenas as diferenças indicadas; integração do ciclo e equivalência das demais funções não estão comprovadas.

| Módulo | Diferença analisada | Evidência e pendência |
| --- | --- | --- |
| `aprendizados.mjs` | Recusa documento de aprendizados cuja identidade do repositório diverge. | `test/aprendizados-core.test.mjs`; HC-049. Integrar promoção e leitura ao ciclo. |
| `cadeia.mjs` | Recusa fases duplicadas, condições inválidas e fase aplicável sem especialista. | `test/cadeia-core.test.mjs`; HC-044 a HC-046. Integração de fases pendente. |
| `contrato-do-repo.mjs` | Na ausência de configuração instalada, seleciona instruções dos diretórios dos arquivos informados, com prioridade ao override; recusa instrução detectada mas ilegível ou externa e informa ausência e truncamento. | `test/perfil-core.test.mjs`; HC-065. Nomes alternativos, instruções globais e integração permanecem pendentes. |
| `contratos.mjs` | Generaliza mensagens e recusa consumidor local resolvido fora da árvore. | `test/contratos-core.test.mjs`; HC-069 e HC-070. Troca concorrente e ciclo pendentes. |
| `estado.mjs` | Valida IDs e números de revisão antes de compor caminhos. | `test/estado-core.test.mjs`; HC-030. Recuperação e concorrência do ciclo pendentes. |
| `evidencias.mjs` | Escrita temporária exclusiva com nome aleatório e limpeza. | `test/escrita-atomica.test.mjs` e `test/evidencia-core.test.mjs`; HC-059. Persistência transacional integral pendente. |
| `isolamento.mjs` | Diretório de onda único e limpeza restrita aos worktrees criados pelo processo. | `test/isolamento-core.test.mjs`; HC-017. Recuperação após interrupção e integração pendentes. |
| `lotes.mjs` | Recusa veredito ausente ou inválido e impede aprovação de cobertura não vista. | `test/lotes-core.test.mjs`; HC-019. Integração das lentes pendente. |
| `veredito.mjs` | Valida identificadores de lentes e recusa diretório de lentes symlinkado observado. | `test/veredito-core.test.mjs`; HC-018. Corridas concorrentes ainda exigem análise. |
| `derivados.mjs` | Critérios derivados ausentes não viram validação vazia. | `test/derivados-core.test.mjs`; HC-033. Validar fluxo de aprovação. |
| `desenhar.mjs` | Remove estimativa fixa de custo e preserva achados ambíguos como correção. | `test/desenho-sabotagem.test.mjs` e `test/historico-desenho.test.mjs`; HC-056 e HC-068. Gate integrado pendente. |
| `despacho.mjs` | Perfil sem correspondência usa marcador do modelo padrão do Codex em vez de nome do provedor anterior. | `test/codex.test.mjs` cobre uso do modelo do perfil e marcador; HC-064. Validar passagem pelo ciclo. |
| `modo-execucao.mjs` | Dispensa exige modo explícito e gera `DISPENSADO`, não `APPROVED`. | `test/modo-execucao-core.test.mjs`; HC-036. Consumidores e certificado pendentes. |
| `incremental.mjs` | Sem histórico completo e válido, nenhuma lente é pulada. | `test/incremental-core.test.mjs`; HC-053. Verificar integração com o gate. |

Os outros módulos diferentes permanecem em análise. Nenhum item desta tabela certifica equivalência ponta a ponta.
