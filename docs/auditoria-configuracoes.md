# Auditoria das configurações

Comparação estrutural JSON com a origem `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Igualdade de conteúdo não prova que a configuração seja carregada pelo ciclo. Os dados particulares da origem não foram copiados.

| Arquivo da origem | Situação no destino | Diferença e decisão |
| --- | --- | --- |
| `cadeia.json` | Conteúdo JSON igual em `motor-core/config/cadeia.json` | Preserva fases; conferir carga, especialistas e execução no ciclo. |
| `especialistas.json` | Adaptado | IDs e instruções preservados; seis modelos alterados para marcador de modelo padrão Codex e metadados explicativos retirados. O uso do modelo do perfil foi corrigido em HC-064. Validar todos os despachos. |
| `perfis.json` | Adaptado | Uma descrição foi generalizada; regras e comandos restantes são iguais na comparação estrutural. Áreas, diretórios e wrappers externos são recusados nos testes isolados (HC-118); validar perfis em repositórios-alvo. |
| `review-criteria.json` | Adaptado | Dois critérios de arquitetura e contrato e a descrição geral foram alterados; os demais campos comparados, incluindo a matriz, são iguais. Conferir se os contratos específicos do repositório são aplicados sem perder verificações pertinentes. |
| `contrato.json` | Ausente | A origem contém caminhos particulares. O fallback seleciona instruções por diretório dos arquivos informados, com prioridade a `AGENTS.override.md`; HC-065 permanece aberto para nomes alternativos, instruções globais e integração; ausência de referência gera aviso e corte de instrução obrigatória recusa o payload (HC-116, HC-117). |
| `precos.json` | Substituição parcial por `lib/custos.mjs` | O formato de cobrança anterior não se aplica; equivalentes da API Codex não são cobrança da assinatura, e faltam sessão condutora e integração. |
| `mcp.json` | Não portado | Configuração específica do provedor anterior; não introduzir Nexus. A política de ferramentas do Codex ainda deve ser validada no ciclo. |
| `especialistas.json.antes`, `perfis.json.antes` | Não usados como configuração ativa | São snapshots históricos; diferenças devem ser consideradas na análise de histórico, sem aplicar arquivos antigos em produção. |
| `politica-de-banco.md` | Adaptado em `motor-core/config/politica-de-banco.md` | Política genérica incluída no prompt de todos os despachos pelo harness, testada com processo Codex simulado. Instruções não são controle técnico de acesso; autorização de ferramentas e integração ao ciclo permanecem pendentes (HC-087). |

A [comparação automatizada dos campos JSON](configuracoes-diff.md) aponta as diferenças sem expor valores. A comparação cobre os arquivos de configuração versionados; comportamento de instalação e uso no ciclo permanece pendente.

A seleção para o payload do motor é uma adaptação baseada nos arquivos informados; ela não substitui nem comprova toda a [descoberta de instruções da CLI Codex](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide), que inclui configuração e escopo próprios.
