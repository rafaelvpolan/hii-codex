# Verificação local da revisão

Confirme o head do PR e o resultado do CI associado a esse mesmo commit. Leia o código completo do head além do diff quando precisar conferir contratos, consumidores ou testes. A skill ainda não automatiza a obtenção da árvore nem comprova a identidade do head remoto.

## Árvore e dependências

Quando precisar executar código ou experimentar mudanças, use uma árvore descartável e isolada do trabalho do usuário, presa ao commit do head conferido. Registre o commit e confirme novamente o head remoto antes de apresentar resultados como atuais. Preserve alterações existentes e nunca faça checkout ou mutação na árvore de trabalho do usuário.

Siga as instruções do repositório e utilize o gerenciador e lockfile correspondentes ao head. Uma instalação com resolução diferente ou dependências emprestadas de outra árvore não comprova falha do PR. Se não for possível garantir a correspondência, registre a verificação como inconclusiva e apresente o CI disponível. O port ainda não oferece o verificador de dependências da origem.

## Prova por mutação

Quando apropriado, introduza uma mudança mínima de cada vez na árvore descartável, registre arquivo e linha, rode os testes pertinentes e restaure a mudança antes da próxima. Anote comando, mutação e resultado. Um teste que continua passando é evidência de que essa mutação específica não foi detectada; considere o cenário e o contrato antes de concluir que existe defeito. Não faça mutações no checkout do usuário.
