---
name: hii-review-pr
description: Revisa pull requests do GitHub com verificação do head, diff, testes e CI.
---

Leia o PR, base, head, diff e comentários relevantes; verifique estado e CI. Revise correção, contratos, concorrência, segurança, dados e testes proporcionais ao diff. Confirme o head novamente antes de qualquer publicação e invalide achados se ele mudou até serem reavaliados. Apresente achados com arquivo, linha, cenário e impacto. A publicação de comentários ou reviews exige pedido explícito; nunca faça merge sem autorização.

Use classe de correção para defeito de comportamento identificado no diff, com cenário e evidência. Lacuna de teste, documentação desatualizada ou melhoria, por si só, não recebe classe de correção; se revelarem um defeito, descreva o comportamento e o impacto. Um achado com classe de correção é bloqueante; se classe e gravidade se contradisserem, reavalie o achado e explicite a incerteza.

Ao ancorar um achado, use a numeração do arquivo no head, incluindo apenas linhas do lado novo dos hunks. Reobtenha o arquivo e o diff do mesmo head; na ausência de worktree, `git show <head>:<caminho>` pode fornecer o conteúdo. Não publique se o head mudou ou se o diff estiver incompleto. O auxiliar `ancoras.mjs` valida consistência das entradas recebidas, mas não busca o PR, não autentica sua origem nem substitui a confirmação do head remoto.

Para cada dimensão aplicável, leia sua seção em [critérios históricos](references/criterios-da-arena.md); para alterações em persistência, complemente com [arquitetura de dados](references/arquitetura-de-dados.md). Para execução ou prova por mutação, siga [verificação local](references/verificacao-local.md). Essas referências orientam a revisão manual. O núcleo as inclui nos pedidos de lentes compatíveis; a rodada própria de revisão de PR ainda não está integrada.

Se o serviço de PR não fornecer o diff ou a lista completa de arquivos, obtenha a base e o head identificados e use o diff Git correspondente ao merge-base. O auxiliar `diff-git.mjs` calcula o diff e a lista com detecção de renomeação e encaminha falhas à triagem pesada; ele não busca objetos nem confirma o head remoto. A execução automática da rodada de PR ainda não o utiliza.

Em pilhas, `pilha.mjs` analisa imports e relações entre testes e produção, sempre no head informado e conferido. Import e nome são indícios, não prova de suficiência; a resolução é conservadora e ainda não autoriza dispensar automaticamente a revisão de testes. CI verde não comprova a abrangência da suíte sem evidência específica para o mesmo head.
