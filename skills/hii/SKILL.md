---
name: hii
description: Executa tarefas de desenvolvimento com classificação de risco, verificação e revisão proporcional baseada nas lições do HII.
---

Leia as instruções do repositório e preserve alterações existentes. Classifique o pedido com `node "$HII_CODEX_HOME/bin/hii.mjs" modo "objetivo" --arquivos arquivo1,arquivo2`. A classificação é recomendação: se o código revelar mais risco, eleve o modo. Se o caminho não estiver disponível, analise o risco diretamente e declare a limitação.

Para trabalho simples, execute e verifique. Para direto ou gate, mantenha estudo, desenho e implementação na mesma sessão, inventarie os requisitos e confira contratos e consumidores. Em gate, registre estados e eventos concorrentes, falhas, repetição, limites e garantias existentes antes de implementar. Aplique o checklist em `references.md`. Quando o pedido exigir o motor HII ou uma execução rastreável, consulte `references/execucao-codex.md` e use os comandos disponíveis na ordem indicada.

Solicite revisão independente apenas quando a plataforma e as instruções da sessão permitirem delegação. Caso contrário, faça revisão própria explicitamente identificada como tal; não afirme independência. Corrija achados verificáveis e execute os testes adequados na árvore final. Evidência é comando executado e seu resultado, não relato. Se uma verificação falhar ou não puder rodar, informe isso. Siga a autorização do usuário para publicação e efeitos externos.
