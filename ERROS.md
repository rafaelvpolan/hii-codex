# Defeitos e pendências do porte

## HC-001 — despacho original depende de Claude

**Aberto.** O harness de origem usa protocolo, lista de ferramentas e configuração MCP do Claude. Não equivale ao Codex. Há adaptador Codex inicial somente para leitura; escrita e tetos em dólares são recusados. Validar isolamento, cancelamento, timeout, formato de saída e custos antes de habilitar o ciclo completo.

## HC-002 — confirmação humana depende do transcript Claude

**Aberto.** O aval original lê formato e sessão do Claude. É necessário mecanismo verificável para Codex; não aceitar transcript inventado ou autorização inferida.

## HC-003 — isolamento de arena não é portátil

**Aberto.** O hook do laboratório é específico do Claude. Ainda não há barreira de leitura equivalente comprovada para Codex ou Kimi. Não atribuir validade aos resultados antes de testá-la.

## HC-004 — suíte de referência falha no checkout parcial

**Aberto.** Ao copiar núcleo e testes, 808 passaram, 46 falharam e 128 foram pulados em 982 testes. A cópia omite skills e configuração privada do Claude; várias asserções também são específicas desse provedor. Classificar cada falha e portar testes aplicáveis, sem remover cobertura só para ficar verde.

## HC-005 — gastos ainda não mensurados

**Aberto.** É necessário medir uso do Codex, incluindo sessão principal e filhos, e obter preço aplicável. Tokens sem preço verificável resultam em custo desconhecido, não zero.

## HC-006 — negação escondia risco posterior

**Corrigido localmente.** `ajustar relatorio sem migration mas alterar auth` era classificado como direto: a negação eliminava toda a oração, inclusive o risco após “mas”. O classificador agora separa conectivos contrastivos; há teste de regressão. Trata-se de heurística inicial, não do classificador completo da origem.

## HC-007 — custo desconhecido tratado como zero em agregação de revisão

**Aberto.** No código de origem `motor/lib/comandos.mjs` há agregações que convertem `custoUsd: null` para zero. Isso não prova custo zero e invalida freio e comparação por custo. Revisar todos os caminhos de soma e propagar custo desconhecido.

## HC-008 — término de subprocessos do Codex

**Aberto.** O adaptador inicial envia sinais ao processo Codex, mas não comprova término de seus descendentes após timeout. Não liberar despacho de escrita antes de testar e garantir término da árvore de processos.
