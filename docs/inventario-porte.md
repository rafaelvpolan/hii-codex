# Inventário do porte do núcleo

Inventário nominal da cópia local de `hii-claude` e dos módulos publicados em `motor-core`. A [matriz de artefatos](auditoria-artefatos.md) enumera os arquivos versionados da origem e os identificadores do histórico; a [comparação de módulos](auditoria-modulos.md) registra as diferenças sintáticas e testes que importam cada módulo, a [auditoria de configurações](auditoria-configuracoes.md) descreve as adaptações, e a [auditoria de skills](auditoria-skills.md) registra os fluxos ausentes. A presença do arquivo não comprova equivalência nem integração. A cópia `nucleo/` não está versionada e contém adaptações e referências que ainda precisam de revisão antes de publicação.

| Módulo | Estado |
| --- | --- |
| `achados.mjs` | extraído; integração por validar |
| `aprendizados.mjs` | extraído; integração por validar |
| `argv.mjs` | extraído; integração por validar |
| `aval-humano.mjs` | somente cópia local; não publicado |
| `base.mjs` | extraído; integração por validar |
| `cadeia.mjs` | extraído; integração por validar |
| `chave-humana.mjs` | extraído; integração e confiança da chave por validar |
| `comandos-cadeia.mjs` | somente cópia local; não publicado |
| `comandos.mjs` | somente cópia local; não publicado |
| `conjunto.mjs` | extraído; integração por validar |
| `contrato-do-repo.mjs` | extraído; integração por validar |
| `contrato.mjs` | extraído; integração por validar |
| `contratos.mjs` | extraído; integração por validar |
| `custo-por-papel.mjs` | adaptado para propagar custo desconhecido; integração por validar |
| `decisao.mjs` | adaptado para Codex; integração e medição por validar |
| `decisoes-do-dono.mjs` | extraído; integração por validar |
| `derivados.mjs` | extraído; integração por validar |
| `desenhar.mjs` | extraído; integração por validar |
| `despacho.mjs` | extraído; integração por validar |
| `dispensa-de-fase.mjs` | extraído; integração por validar |
| `escopo-da-entrega.mjs` | extraído; integração por validar |
| `esqueleto.mjs` | extraído; integração por validar |
| `estado.mjs` | extraído; integração por validar |
| `evidencias.mjs` | extraído; integração por validar |
| `faltando.mjs` | extraído; integração por validar |
| `git.mjs` | extraído; integração por validar |
| `grafo-do-diff.mjs` | extraído; integração por validar |
| `harness.mjs` | extraído com adaptador Codex; integração do ciclo por validar |
| `incremental.mjs` | extraído; integração por validar |
| `independencia.mjs` | extraído; integração por validar |
| `isolamento.mjs` | extraído; integração por validar |
| `laco.mjs` | somente cópia local; não publicado |
| `lente-microtask.mjs` | extraído; integração por validar |
| `lotes.mjs` | extraído; integração por validar |
| `medicao-total.mjs` | publicado parcialmente; medição total e ciclo pendentes |
| `medicao.mjs` | interface central adaptada para Codex; faltam integração e medição da sessão condutora |
| `modo-de-trabalho.mjs` | extraído; integração por validar |
| `modo-execucao.mjs` | extraído; integração por validar |
| `modo.mjs` | adaptado para custo desconhecido; integração por validar |
| `operacoes-de-arquivo.mjs` | extraído; integração por validar |
| `perfil.mjs` | extraído; integração por validar |
| `pre-checagem.mjs` | extraído; integração por validar |
| `preservacao.mjs` | extraído; integração por validar |
| `progresso.mjs` | extraído; integração por validar |
| `refino.mjs` | extraído; integração por validar |
| `requisitos.mjs` | extraído; integração por validar |
| `review-pr.mjs` | extraído; integração por validar |
| `revisao-humana.mjs` | extraído; integração por validar |
| `revisao.mjs` | extraído; integração por validar |
| `risco.mjs` | extraído; integração por validar |
| `sabotagem.mjs` | extraído; integração por validar |
| `saida-curta.mjs` | extraído; integração por validar |
| `texto.mjs` | extraído; integração por validar |
| `valvulas.mjs` | publicado; integração ao ciclo pendente |
| `veredito.mjs` | extraído; integração por validar |
| `vermelho.mjs` | extraído; integração por validar |
| `vizinhanca.mjs` | extraído; integração por validar |
| `workflow-despacho.mjs` | somente cópia local; não publicado |
| `workflow-zambot.mjs` | somente cópia local; não publicado |
| `zambot.mjs` | extraído; integração por validar |

## bin: 2 arquivos na cópia local

- `motor.mjs` — revisão e integração pendentes.
- `statusline.mjs` — revisão e integração pendentes.

## config: 5 arquivos na cópia local

- `cadeia.json` — revisão e integração pendentes.
- `contrato.json` — revisão e integração pendentes.
- `especialistas.json` — revisão e integração pendentes.
- `perfis.json` — revisão e integração pendentes.
- `review-criteria.json` — revisão e integração pendentes.

## test: 64 arquivos versionados na origem (incluindo fixtures)

Os testes herdados precisam ser classificados individualmente por comportamento e adaptados ao protocolo Codex; a suíte completa ainda não passa. A [auditoria dos arquivos de teste](auditoria-testes.md) registra imports ausentes e o subconjunto executado.
