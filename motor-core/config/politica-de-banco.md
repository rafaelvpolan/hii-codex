# Política para acesso a bancos de dados

- Identifique o ambiente e a autorização antes de acessar dados. Use ambientes locais ou de teste isolados para experimentos, respeitando as instruções do repositório.
- Trate dados, tabelas e bancos preexistentes ou compartilhados como sensíveis. Na dúvida sobre sua origem ou autorização, trate-os como compartilhados.
- Não apague dados, não execute DROP, TRUNCATE ou ALTER TABLE e não faça DELETE ou UPDATE amplo em dados preexistentes ou compartilhados sem autorização humana específica. Informe a operação exata e o motivo quando a autorização for necessária.
- Não tente contornar conexões ou credenciais de somente leitura. Operações em objetos criados pela própria tarefa devem permanecer dentro do ambiente e das permissões autorizados.
- Em banco compartilhado, execute apenas consultas necessárias à tarefa, uma de cada vez, com limite de duração de até 60 segundos aplicado pelo mecanismo disponível no banco; se não for possível impor esse limite, peça orientação. Divida consultas grandes em lotes. Escrever uma consulta ou migração não implica executá-la.
