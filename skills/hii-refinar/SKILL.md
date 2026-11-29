---
name: hii-refinar
description: Refina código alterado conforme os padrões do repositório, preservando comportamento e verificando regressões.
---

# Refino de código

Refine os arquivos autorizados e relacionados à entrega. Preserve alterações existentes e leia as instruções aplicáveis, o contrato e a vizinhança real no disco: estruturas, nomes, imports, exports e convenções do pacote. Se o contrato e a prática local divergirem, siga as instruções de maior prioridade, registre a divergência e evite reorganizar áreas fora do escopo.

Antes de editar, identifique as garantias observáveis afetadas e os testes existentes para cada uma: respostas, erros, rotas, permissões, formatos, exports, persistência, concorrência e efeitos externos, quando pertinentes. Acrescente testes de comportamento necessários antes de mudar a estrutura; verifique que eles passam inicialmente. Consulte a documentação ou fonte da versão instalada das bibliotecas quando a mudança depender do comportamento delas.

Reutilize estruturas locais, renomeie ou extraia somente o necessário e não mude comportamento, contrato público nem áreas não relacionadas. Se surgir necessidade de mudança funcional, trate-a conforme o pedido do usuário em vez de apresentá-la como simples refino.

Revise o diff em busca de regressões, imports quebrados, exports perdidos, garantias enfraquecidas e testes alterados apenas para passar. Corrija os achados e execute as verificações adequadas na árvore final. Solicite revisão independente apenas quando delegação estiver autorizada; caso contrário, informe que foi revisão própria. Comunique o que mudou, as divergências entre contrato e prática local, as garantias verificadas e os resultados ou limitações dos testes.

O módulo de refino do motor ainda não está integrado à CLI pública nem ao ciclo de evidências e certificado; não afirme que esses gates foram executados sem evidência.
