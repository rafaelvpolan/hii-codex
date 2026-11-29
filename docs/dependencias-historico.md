# Dependências identificadas dos testes históricos

Origem: `672ac32d95e80ba474f52c12bad2ac536bf07c02`. Gerado por `python3 tools/auditar-historico.py --origem <checkout> --saida docs/dependencias-historico.md`.

A associação usa menção textual ao ID em cada arquivo de teste e imports diretos de `../lib/`. Um arquivo pode conter vários casos e dependências que não se aplicam a todos. Imports indiretos, testes sem ID e testes dinâmicos podem não aparecer. **Nenhuma categoria comprova equivalência, falha ou sucesso do caso.**

| ID | Classificação da evidência textual | Testes de origem | Módulos importados ausentes no destino |
| --- | --- | --- | --- |
| E-1 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-2 | Sem teste com ID identificado | — | — |
| E-3 | Sem teste com ID identificado | — | — |
| E-4 | Sem teste com ID identificado | — | — |
| E-5 | Sem teste com ID identificado | — | — |
| E-6 | Sem teste com ID identificado | — | — |
| E-7 | Sem teste com ID identificado | — | — |
| E-8 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-9 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-10 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-11 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-12 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-13 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-14 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-15 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-16 | Import ausente em teste associado | `erros-pendentes.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-17 | Import ausente em teste associado | `despacho-workflow.test.mjs` | `workflow-despacho.mjs` |
| E-18 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-19 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-20 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-21 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-22 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-23 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-24 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-25 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-26 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-27 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-28 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-29 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-30 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-31 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-32 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-33 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-34 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-35 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-36 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-37 | Import ausente em teste associado | `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-38 | Import ausente em teste associado | `correcao-20261102-g5.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-39 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-40 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-41 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-42 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-43 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-44 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `arena-sem-commit.test.mjs`, `correcao2-fluxo.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-45 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-46 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `correcao2-fluxo.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-47 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `correcao2-fluxo.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-48 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-49 | Import ausente em teste associado | `arena-correcao1.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-50 | Import ausente em teste associado | `correcao2-isolamento.test.mjs`, `lab-1810.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-51 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-52 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-53 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-54 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-55 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-56 | Import ausente em teste associado | `correcao2-isolamento.test.mjs`, `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-57 | Import ausente em teste associado | `correcao2-isolamento.test.mjs`, `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-58 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-59 | Import ausente em teste associado | `correcao2-isolamento.test.mjs` | `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-60 | Import ausente em teste associado | `correcao2-fluxo.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-61 | Sem teste com ID identificado | — | — |
| E-62 | Sem teste com ID identificado | — | — |
| E-63 | Sem teste com ID identificado | — | — |
| E-64 | Sem teste com ID identificado | — | — |
| E-65 | Sem teste com ID identificado | — | — |
| E-66 | Sem teste com ID identificado | — | — |
| E-67 | Sem teste com ID identificado | — | — |
| E-68 | Sem teste com ID identificado | — | — |
| E-69 | Sem teste com ID identificado | — | — |
| E-70 | Sem teste com ID identificado | — | — |
| E-71 | Sem teste com ID identificado | — | — |
| E-72 | Sem teste com ID identificado | — | — |
| E-73 | Sem teste com ID identificado | — | — |
| E-74 | Sem teste com ID identificado | — | — |
| E-75 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `correcao2-fechamento.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-76 | Import ausente em teste associado | `correcao2-fechamento.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-77 | Import ausente em teste associado | `correcao2-fechamento.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-78 | Import ausente em teste associado | `correcao2-fechamento.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-79 | Import ausente em teste associado | `correcao2-fechamento.test.mjs`, `correcao2-fluxo.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-80 | Import ausente em teste associado | `correcao2-fechamento.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-81 | Import ausente em teste associado | `correcao-20261102-g3.test.mjs`, `correcao-20261102-g4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-82 | Import ausente em teste associado | `correcao-20261102-g5.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-83 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-84 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-85 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-86 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-87 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-88 | Import ausente em teste associado | `correcao3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-89 | Import ausente em teste associado | `correcao4.test.mjs` | `comandos.mjs`, `valvulas.mjs` |
| E-90 | Import ausente em teste associado | `correcao4.test.mjs` | `comandos.mjs`, `valvulas.mjs` |
| E-91 | Import ausente em teste associado | `correcao4.test.mjs` | `comandos.mjs`, `valvulas.mjs` |
| E-92 | Import ausente em teste associado | `correcao4.test.mjs` | `comandos.mjs`, `valvulas.mjs` |
| E-93 | Import ausente em teste associado | `correcao4.test.mjs` | `comandos.mjs`, `valvulas.mjs` |
| E-94 | Sem teste com ID identificado | — | — |
| E-95 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-96 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-97 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-98 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-99 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-100 | Import ausente em teste associado | `correcao4.test.mjs`, `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs`, `valvulas.mjs` |
| E-101 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-102 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-103 | Import ausente em teste associado | `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-104 | Import ausente em teste associado | `correcao-20261102-g4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-105 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-106 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-107 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-108 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-109 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-110 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-111 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-112 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-113 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-114 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-115 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-116 | Import ausente em teste associado | `correcao-20261102-g3.test.mjs`, `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-117 | Import ausente em teste associado | `pacote-qi-revisao.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-118 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs`, `revisao-20261102.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs` |
| E-119 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-120 | Import ausente em teste associado | `correcao-20261102-g3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-121 | Import ausente em teste associado | `correcao-20261102-g5.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-122 | Import ausente em teste associado | `propagacao-skills.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-123 | Import ausente em teste associado | `propagacao-skills.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-124 | Import ausente em teste associado | `correcao-20261102-g4.test.mjs`, `propagacao-skills.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-125 | Import ausente em teste associado | `rechecagem-lote3.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-126 | Import ausente em teste associado | `rechecagem-lote3.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-127 | Import ausente em teste associado | `rechecagem-lote3.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-128 | Import ausente em teste associado | `rechecagem-lote3.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-129 | Import ausente em teste associado | `propagacao-skills.test.mjs`, `rechecagem-lote3.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs` |
| E-130 | Import ausente em teste associado | `correcao-20261102-g5.test.mjs`, `fatia03-e261-e264.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-131 | Import ausente em teste associado | `convergencia-f4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-132 | Import ausente em teste associado | `convergencia-f4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-133 | Import ausente em teste associado | `convergencia-f4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-134 | Import ausente em teste associado | `convergencia-f4.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-135 | Import ausente em teste associado | `convergencia-f4.test.mjs`, `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-136 | Import ausente em teste associado | `eficiencia-lote5.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-137 | Import ausente em teste associado | `eficiencia-lote5.test.mjs`, `filho-e-medicao.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-138 | Import ausente em teste associado | `eficiencia-lote5.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-139 | Import ausente em teste associado | `arena-sem-commit.test.mjs`, `correcao2-fluxo.test.mjs`, `eficiencia-lote5.test.mjs`, `lote7.test.mjs`, `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-140 | Import ausente em teste associado | `eficiencia-lote5.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-141 | Import ausente em teste associado | `eficiencia-lote5.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-142 | Import ausente em teste associado | `filho-e-medicao.test.mjs`, `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-143 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-144 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-145 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-146 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-147 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-148 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-149 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-150 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-151 | Import ausente em teste associado | `lote7.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-152 | Import ausente em teste associado | `lote7.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-153 | Import ausente em teste associado | `lote7.test.mjs`, `revisao-20261102.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-154 | Import ausente em teste associado | `lote7.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-155 | Import ausente em teste associado | `lote7.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-156 | Import ausente em teste associado | `lote7.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-157 | Import ausente em teste associado | `correcao-20261102-g3.test.mjs`, `fatia06-e269.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-158 | Import ausente em teste associado | `arena-correcao1.test.mjs`, `correcao-20261102-g4.test.mjs`, `revisao-20261102.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-159 | Import ausente em teste associado | `correcao-20261102-g3.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-160 | Import ausente em teste associado | `lote8.test.mjs`, `lote9.test.mjs`, `pacote-qi.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-161 | Import ausente em teste associado | `lote9.test.mjs` | `comandos.mjs` |
| E-162 | Import ausente em teste associado | `lab-1810.test.mjs`, `lab-1910.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-163 | Import ausente em teste associado | `lab-1810.test.mjs` | `comandos.mjs` |
| E-164 | Import ausente em teste associado | `banco-e-leitura-fora.test.mjs`, `lab-1810.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `valvulas.mjs`, `workflow-despacho.mjs` |
| E-165 | Import ausente em teste associado | `lab-1810.test.mjs` | `comandos.mjs` |
| E-166 | Import ausente em teste associado | `lab-1810.test.mjs` | `comandos.mjs` |
| E-167 | Import ausente em teste associado | `banco-e-leitura-fora.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `valvulas.mjs`, `workflow-despacho.mjs` |
| E-168 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs` | `comandos.mjs` |
| E-169 | Import ausente em teste associado | `correcao-20261102-g4.test.mjs`, `lab-1910.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-170 | Import ausente em teste associado | `lab-1910.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-171 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs` | `comandos.mjs` |
| E-172 | Import ausente em teste associado | `correcao-20261102-g4.test.mjs`, `lab-1910.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-173 | Sem teste com ID identificado | — | — |
| E-174 | Import ausente em teste associado | `lab-2010.test.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` |
| E-175 | Import ausente em teste associado | `lab-2010.test.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` |
| E-176 | Import ausente em teste associado | `lab-2010.test.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` |
| E-177 | Import ausente em teste associado | `lab-2010.test.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` |
| E-178 | Sem teste com ID identificado | — | — |
| E-179 | Import ausente em teste associado | `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-180 | Import ausente em teste associado | `lab-2010.test.mjs` | `aval-humano.mjs`, `workflow-zambot.mjs` |
| E-181 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs`, `revisao-20261102.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-182 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs` | `comandos.mjs` |
| E-183 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-184 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs` | `comandos.mjs` |
| E-185 | Import ausente em teste associado | `correcao-20261102-g2.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-186 | Sem teste com ID identificado | — | — |
| E-187 | Sem teste com ID identificado | — | — |
| E-188 | Sem teste com ID identificado | — | — |
| E-189 | Import ausente em teste associado | `lab-1910.test.mjs`, `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-190 | Sem teste com ID identificado | — | — |
| E-191 | Import ausente em teste associado | `lote6.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-192 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-193 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-194 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-195 | Import ausente em teste associado | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` | `valvulas.mjs` |
| E-196 | Import ausente em teste associado | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` | `valvulas.mjs` |
| E-197 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-198 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-199 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-200 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-201 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-202 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-203 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-204 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-205 | Sem teste com ID identificado | — | — |
| E-206 | Import ausente em teste associado | `causas-e216.test.mjs`, `correcao-20261102-g1.test.mjs`, `correcao-20261102-g3.test.mjs`, `correcao-20261102-g5.test.mjs`, `despacho-workflow.test.mjs`, `erros-pendentes.test.mjs`, `isolamento-da-suite.test.mjs`, `review-pr-apoio.test.mjs`, `revisao-20261102.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`, `valvulas.mjs`, `workflow-despacho.mjs` |
| E-207 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-208 | Import ausente em teste associado | `causas-e216.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-209 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-210 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-211 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-212 | Import ausente em teste associado | `sem-aprovacao-de-valor.test.mjs` | `comandos.mjs`, `laco.mjs` |
| E-213 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-214 | Import ausente em teste associado | `causas-e216.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-215 | Import ausente em teste associado | `causas-e216.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-216 | Import ausente em teste associado | `causas-e216.test.mjs`, `correcao-20261102-g2.test.mjs`, `filho-e-medicao.test.mjs`, `lab-2010.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs`, `workflow-zambot.mjs` |
| E-217 | Import ausente em teste associado | `causas-e216.test.mjs`, `correcao2-fluxo.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-218 | Import ausente em teste associado | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` | `valvulas.mjs` |
| E-219 | Sem teste com ID identificado | — | — |
| E-220 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-221 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-222 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-223 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-224 | Import ausente em teste associado | `review-pr-apoio.test.mjs` | `valvulas.mjs` |
| E-225 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-226 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-227 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-228 | Import ausente em teste associado | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` | `valvulas.mjs` |
| E-229 | Import ausente em teste associado | `review-pr-apoio.test.mjs`, `review-pr-rodada.test.mjs` | `valvulas.mjs` |
| E-230 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-231 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-232 | Imports diretos identificados no destino | `review-pr-rodada.test.mjs` | — |
| E-233 | Import ausente em teste associado | `arena2-r1.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-234 | Sem teste com ID identificado | — | — |
| E-235 | Sem teste com ID identificado | — | — |
| E-236 | Import ausente em teste associado | `arena2-r1.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-237 | Sem teste com ID identificado | — | — |
| E-238 | Import ausente em teste associado | `correcao-20261102-g1.test.mjs` | `comandos.mjs` |
| E-239 | Import ausente em teste associado | `causas-e216.test.mjs` | `aval-humano.mjs`, `comandos-cadeia.mjs`, `comandos.mjs`, `laco.mjs` |
| E-240 | Sem teste com ID identificado | — | — |
| E-241 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-242 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-243 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-244 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-245 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-246 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-247 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-248 | Import ausente em teste associado | `contornados-e241-e248.test.mjs` | `comandos.mjs` |
| E-249 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-250 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-251 | Sem teste com ID identificado | — | — |
| E-252 | Sem teste com ID identificado | — | — |
| E-253 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-254 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-255 | Import ausente em teste associado | `fatia02-e255-e260.test.mjs` | `comandos.mjs` |
| E-256 | Import ausente em teste associado | `construir-sem-saida-e249.test.mjs` | `comandos-cadeia.mjs`, `comandos.mjs` |
| E-257 | Import ausente em teste associado | `fatia02-e255-e260.test.mjs` | `comandos.mjs` |
| E-258 | Import ausente em teste associado | `fatia02-e255-e260.test.mjs` | `comandos.mjs` |
| E-259 | Import ausente em teste associado | `fatia02-e255-e260.test.mjs` | `comandos.mjs` |
| E-260 | Import ausente em teste associado | `fatia02-e255-e260.test.mjs` | `comandos.mjs` |
| E-261 | Import ausente em teste associado | `fatia03-e261-e264.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-262 | Import ausente em teste associado | `fatia03-e261-e264.test.mjs`, `fatia04-e265.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-263 | Import ausente em teste associado | `fatia03-e261-e264.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-264 | Import ausente em teste associado | `arena-sem-commit.test.mjs`, `fatia03-e261-e264.test.mjs` | `aval-humano.mjs`, `comandos.mjs`, `laco.mjs` |
| E-265 | Imports diretos identificados no destino | `fatia04-e265.test.mjs` | — |
| E-266 | Imports diretos identificados no destino | `fatia05-e266.test.mjs` | — |
| E-267 | Imports diretos identificados no destino | `fatia05-e267.test.mjs` | — |
| E-268 | Imports diretos identificados no destino | `fatia06-e268.test.mjs` | — |
| E-269 | Imports diretos identificados no destino | `fatia06-e269.test.mjs` | — |
| E-270 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-271 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-272 | Imports diretos identificados no destino | `fatia06-e269.test.mjs` | — |
| E-273 | Import ausente em teste associado | `fatia08-e273.test.mjs` | `comandos.mjs` |
| E-274 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-275 | Imports diretos identificados no destino | `fatia09-e275.test.mjs` | — |
| E-276 | Import ausente em teste associado | `fatia09-e276.test.mjs` | `comandos.mjs` |
| E-278 | Import ausente em teste associado | `a10-fatiaA.test.mjs` | `comandos.mjs` |
| E-279 | Import ausente em teste associado | `a10-fatiaA.test.mjs` | `comandos.mjs` |
| E-280 | Import ausente em teste associado | `a10-fatiaA.test.mjs` | `comandos.mjs` |
| E-281 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-282 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-283 | Import ausente em teste associado | `a10-fatiaB.test.mjs` | `aval-humano.mjs`, `comandos.mjs` |
| E-284 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-285 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-286 | Import ausente em teste associado | `a10-fatiaA.test.mjs` | `comandos.mjs` |
| E-287 | Import ausente em teste associado | `a10-fatiaC.test.mjs`, `arena-sem-commit.test.mjs` | `comandos.mjs`, `laco.mjs`, `medicao-total.mjs` |
| E-288 | Import ausente em teste associado | `a10-fatiaC.test.mjs` | `comandos.mjs`, `medicao-total.mjs` |
| E-289 | Sem teste com ID identificado | — | — |

Total: 288 entradas. Import ausente em teste associado: 235; Imports diretos identificados no destino: 17; Sem teste com ID identificado: 36.
