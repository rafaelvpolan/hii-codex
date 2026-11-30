# Interfaces ausentes do harness da origem

Comparação com `hii/lib/harness.mjs` no commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. O destino usa `motor-core/lib/harness.mjs` e `lib/codex.mjs`. As classificações são por responsabilidade, não certificam o ciclo completo; testes com processos simulados não garantem comportamento de todos os ambientes.

| Exports da origem | Papel e situação no Codex |
| --- | --- |
| `TEMPO_BASE_DO_AGENTE_MS`, `FATOR_DO_EFFORT` | Base e multiplicadores do timeout; `lib/codex.mjs` implementa `tempoLimiteDoAgente`, com validação em `test/codex.test.mjs`. Falta uso pelo ciclo completo. |
| `ttlDoCacheDoFilho` | Configuração específica do cache do provedor anterior. Não foi transportada; uso e custo de cache do Codex precisam de medição própria. |
| `ambienteDoFilho` | Configuração de ambiente do provedor anterior. O adaptador aceita ambiente do chamador; a arena tem ambiente descartável separado. Filtragem e herança adequadas a todos os despachos ainda precisam de integração e prova. |
| `agentesVivos` | Contagem dos processos filhos para gerenciamento de sinais. O adaptador contém grupo de processo e há testes de timeout; registro e encerramento de todos os filhos no ciclo continuam pendentes. |
| `ferramentasDoEspecialista`, `argvDoEspecialista` | Lista de ferramentas e argumentos do CLI anterior. O adaptador seleciona escopo `read-only` ou `workspace-write`; equivalência de autorização por ferramenta e negação precisa de validação no Codex. |
| `foraDaListaBranca` | Conferia ferramentas observadas na inicialização do provedor anterior. A resposta do adaptador não comprova lista completa de ferramentas permitidas; falta mecanismo equivalente ou validação de sandbox apropriada. |
| `separarContrato`, `textoDasRegras` | Separação e montagem de regras do repositório para o despacho anterior. O destino possui `blocoDoContrato`, seletor de instruções e prompt; origem, prioridade, integridade e entrega a todos os despachos ainda não foram comprovadas ponta a ponta. |
| `lerPoliticaDeBanco` | Carregava política de banco da instalação anterior. O harness Codex injeta política genérica no prompt (`test/harness-core.test.mjs`); isso não impõe controle técnico de acesso. |
| `SERVIDOR_MCP`, `arquivoDoMcp`, `configDoMcp`, `ENV_SOMENTE_LEITURA`, `configDeLeitura`, `mcpDoRepositorio` | Configuração e restrição do servidor de banco do ambiente anterior. Não há substituição integrada equivalente; não copiar nomes ou configuração privada. Qualquer acesso de banco no Codex exige política e isolamento verificáveis. |
| `repositorioAutorizado`, `origemDoRepo`, `repoDoDespacho` | Associavam autorização de MCP ao repositório e remoto. Não há aplicação equivalente comprovada no Codex; validar identidade e autorização antes de habilitar recursos externos. |
| `notaDasDependenciasFora`, `notaDaLeituraFora` | Orientavam sobre dependências e diretórios externos. O adaptador Codex recusa `dirsDeLeitura` adicionais; o harness detecta dependências externas em casos específicos. Suporte seguro à leitura externa continua pendente. |
| `classificarNegacao` | Classificava negações registradas pelo provedor anterior. O adaptador captura erros e eventos do Codex, mas uma classificação equivalente de negações e seu uso pelo laço não foram comprovados. |

A lista cobre os 23 exports que a comparação encontra ausentes no módulo homônimo. Algumas responsabilidades são específicas da origem e outras são requisitos de segurança: sua ausência pelo nome, por si só, não decide se a funcionalidade foi portada. Ver [comparação de exports](auditoria-exports.md) e [auditoria do ciclo](auditoria-ciclo.md).

O adaptador recusa eventos JSON que não sejam objetos com tipo textual sem interromper o processo chamador (`test/codex.test.mjs`, HC-268). Isso não valida integralmente todos os tipos de evento do protocolo Codex.
