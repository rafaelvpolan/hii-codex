# Microtarefas do porte e da arena

Fonte de acompanhamento: `ERROS.md` e `inventario-porte.md`. A ordem abaixo é de dependência; concluir uma etapa exige evidência reproduzível, não apenas presença de arquivo. Estado: `[x]` concluído; `[ ]` pendente.

1. [x] Inventariar os módulos da cópia de origem e o que já foi extraído. Evidência: `inventario-porte.md`; o inventário não certifica equivalência.
2. [ ] Auditar a cópia local e classificar cada módulo, configuração, skill e teste da origem como portado, adaptado ou não aplicável, com justificativa e correspondência no destino. Remover dados particulares antes de publicar.
3. [ ] Portar o estado persistente e a CLI de ciclo (abrir, plano, checkpoint, evidências e fecho), preservando migração e segurança de caminhos; testar ciclo determinístico offline.
4. [ ] Adaptar o harness ao contrato real da CLI Codex: escopos, perfil, schema, erros, cancelamento, uso e leitura adicional; portar mocks e testes de comportamento. Resolver HC-001, HC-008, HC-012, HC-020 e HC-024.
5. [ ] Substituir autorização e aval dependentes do transcript anterior por mecanismo verificável do Codex; testar sessão errada, dados forjados, expiração e árvore alterada. Resolver HC-002.
6. [ ] Integrar uso de sessão e despachos, deduplicação e equivalente de API por modelo; propagar desconhecido e apresentar separadamente cobrança real. Definir freio compatível com o que a CLI realmente permite, sem alegar teto rígido inexistente. Resolver HC-005, HC-007, HC-013, HC-025 e HC-028.
7. [ ] Integrar planejamento, especialistas, fases, paralelismo, revisão, reparo, aprendizado e proteção das verificações ao ciclo; conferir as melhorias históricas contra a matriz da etapa 2.
8. [ ] Corrigir operações de arquivo sob falhas e concorrência, com testes para falha intermediária, substituição de caminhos e recuperação. Resolver HC-026.
9. [ ] Portar e executar testes herdados aplicáveis offline com binários falsos; justificar diferenças de plataforma e corrigir regressões. Executar testes do projeto e uma execução real controlada do ciclo completo. Resolver HC-004 e HC-012.
10. [ ] Integrar motor completo ao perfil isolado da arena; validar chamadas internas, credenciais, rede, ferramentas, processos descendentes e limpeza em falhas para ambas as variantes. Resolver HC-003, HC-008, HC-009 e HC-023.
11. [ ] Integrar executor, gate independente, coleta de todos os custos e avaliador cego com rubrica; registrar evidência verificável do ciclo e da integridade das árvores. Testar casos simples, médios e complexos com soluções de controle.
12. [ ] Executar gates e CI sobre o commit final, auditar segredos e ausência de integrações indesejadas, publicar na `main` a partir dela e conferir o commit e a visibilidade no GitHub. Só marcar `cicloCompleto` após as etapas anteriores comprovadas.
13. [ ] Iniciar bateria competitiva apenas com arena validada; registrar falhas em `ERROS.md`, corrigir e repetir. Não declarar superioridade antes de medições suficientes.
'''
