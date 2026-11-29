# Auditoria das skills

Origem: commit `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Esta comparação examina os fluxos e arquivos, não certifica execução. Instruções e nomes particulares da instalação de origem devem ser generalizados para o repositório-alvo e para o Codex.

| Skill da origem | Destino | Comportamento observado e lacunas |
| --- | --- | --- |
| `hii` | `skills/hii/SKILL.md` | A origem orienta ciclo com abertura, plano, fases, despacho, revisão, aval, evidências e fecho, além de referências por etapa. O destino classifica risco e fornece orientações resumidas; `bin/hii.mjs` aceita apenas `modo`. Não há execução integrada do ciclo. |
| `hii-plan` | `skills/hii-plan/SKILL.md` | O destino resume estudo, plano, riscos e revisão, mas não reproduz os comandos de plano, as tabelas, a reconciliação e a integração com execução presentes na origem. |
| `hii-review` | `skills/hii-review/SKILL.md` | O destino pede revisão do diff e comunicação de achados; não implementa o planejamento determinístico, seleção de lentes, execução e consolidação do fluxo da origem. |
| `hii-review-pr` | `skills/hii-review-pr/SKILL.md` | O destino orienta verificar PR, head e CI e exige autorização para publicar. Os auxiliares `apoio.mjs`, `pilha.mjs`, `triagem.mjs` e `rodada.mjs` e as referências da origem não estão presentes como parte da skill. Há funções parciais em `motor-core/lib/review-pr.mjs`, ainda não integradas. |
| `hii-refinar` | Ausente | A origem descreve refino conforme padrões locais e lente pós-refino. `motor-core/lib/refino.mjs` existe, mas não substitui a skill nem comprova fluxo completo. |

As referências individuais de `skills/hii/references/` e a referência de `hii-plan` não têm correspondência individual no destino: parte foi condensada em `skills/hii/references.md` e precisa ser comparada item a item. `instalar.sh` instala as quatro skills existentes e exige `HII_CODEX_HOME`; ele não instala refino nem torna disponível a CLI completa. A execução real do motor e sua integração com a arena seguem bloqueadas por HC-023 e HC-066.
