import { parse } from '@babel/parser'
import { exportacoes } from './analise-exports.mjs'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const pin='672ac32d95e80ba474f52c12bad2ac536bf07c02', raiz=fileURLToPath(new URL('..',import.meta.url)), args=process.argv.slice(2)
if(args.length!==4||args[0]!=='--origem'||args[2]!=='--saida')throw new Error('uso: --origem <checkout> --saida <arquivo>')
const origem=resolve(args[1]), git=(...xs)=>execFileSync('git',['-C',origem,...xs],{encoding:'utf8'})
if(git('rev-parse','HEAD').trim()!==pin)throw new Error('origem fora do commit fixado')
git('diff','--quiet','HEAD','--','hii/lib/comandos.mjs','hii/lib/comandos-cadeia.mjs')
const locais=[]
for(const dir of ['motor-core/lib','lib'])for(const item of readdirSync(join(raiz,dir)).filter(x=>x.endsWith('.mjs')).sort()){
 const path=join(dir,item), fonte=readFileSync(join(raiz,path),'utf8')
 for(const nome of exportacoes(fonte).keys())locais.push({nome,path})
}
// Mapeamentos inspecionados: a função indicada cobre apenas parte da responsabilidade.
const conhecidos={
 'comandos.mjs:abrir':['motor-core/lib/abrir-codex.mjs','abrirExecucaoCodex'],
 'comandos.mjs:aprovarPlano':['motor-core/lib/plano-codex.mjs','aprovarRascunhoAssinado'],
 'comandos.mjs:proxima':['motor-core/lib/despacho-codex.mjs','prepararProximaMicrotask'],
 'comandos.mjs:encerrarMicrotask':['motor-core/lib/despacho-codex.mjs','concluirMicrotaskCodex'],
 'comandos.mjs:evidencias':['motor-core/lib/evidencia-codex.mjs','coletarEvidenciaCodex'],
 'comandos.mjs:refazerVermelho':['motor-core/lib/refazer-vermelho-codex.mjs','refazerVermelhoCodex'],
 'comandos.mjs:zambot':['motor-core/lib/gate-execucao.mjs','executarGateDaExecucao'],
 'comandos.mjs:descreverFasesPendentes':['motor-core/lib/fases-codex.mjs','diagnosticarFasesCodex'],
 'comandos-cadeia.mjs:despachar':['motor-core/lib/despacho-codex.mjs','despacharMicrotaskIsolada'],
}
// Análise individual do módulo de orquestração de fases; não pressupõe paridade.
const detalhesCadeia = {
 despacho:['Parcial','Seleção de especialistas em `decidirEspecs`; comando completo e contexto integrados não comprovados.', 'motor-core/lib/despacho.mjs','decidirEspecs'],
 cadeia:['Parcial','`diagnosticarFasesCodex` mostra candidatas; não marca fases como cumpridas.', 'motor-core/lib/fases-codex.mjs','diagnosticarFasesCodex'],
 passo:['Ausente','Abertura sequencial de fases e cobertura no ciclo não foram portadas.'],
 faseAbertaPorId:['Ausente','Não há seleção equivalente de tentativa de fase aberta.'],
 encerrarPasso:['Ausente','Fechamento de fases e verificações associadas não estão integrados.'],
 economia:['Parcial','`medirTentativasRegistradas` agrega escopo limitado; condutora, gate e custos faturados faltam.', 'motor-core/lib/medicao-sessao-codex.mjs','medirTentativasRegistradas'],
 trabalhoAMao:['Ausente','Não há classificação equivalente do trabalho manual para o relatório de economia.'],
 fechoDaEconomia:['Ausente','Apresentação e fecho do relatório de economia não foram portados.'],
 planDaCadeia:['Parcial','`montarPlanoDaCadeia` monta plano isolado; CLI e validação integral da cadeia faltam.', 'motor-core/lib/cadeia.mjs','montarPlanoDaCadeia'],
 despachar:['Parcial','`despacharMicrotaskIsolada` vincula plano e proposta; operação por fase, ferramentas e fecho integral faltam.', 'motor-core/lib/despacho-codex.mjs','despacharMicrotaskIsolada'],
 aplicarPedidoDeOperacoes:['Parcial','`aplicarOperacoes` existe em componente isolado; ingestão do pedido e diário no ciclo faltam.', 'motor-core/lib/operacoes-de-arquivo.mjs','aplicarOperacoes'],
 escritasForaDaEntrega:['Parcial','Despacho limita o write set; regra histórica de subprojetos e parada integrada não foram demonstradas.', 'motor-core/lib/despacho-codex.mjs','despacharMicrotaskIsolada'],
 caiuNaApi:['Ausente','Não há classificação equivalente de erro da API com política de redespacho.'],
 motivoSemBanco:['Ausente','Política em prompt existe, mas autorização técnica equivalente de banco não foi demonstrada.'],
 acessoDaMicrotask:['Ausente','Controle equivalente de banco e leitura fora do checkout não está integrado.'],
 registrarArquivosForaDoPlano:['Parcial','Despacho recusa alterações fora do write set; registro histórico e reconciliação não são equivalentes.', 'motor-core/lib/despacho-codex.mjs','despacharMicrotaskIsolada'],
 despacharOnda:['Ausente','Execução e integração de ondas paralelas não estão ligadas à CLI.'],
 agentes:['Parcial','Medição de tentativas registradas existe; relatório de agentes, negações e sessões filhas não é equivalente.', 'motor-core/lib/medicao-sessao-codex.mjs','medirTentativasRegistradas'],
 refinar:['Parcial','`despacharRefino` existe isoladamente; aval, lente pós-refino e fecho integrados faltam.', 'motor-core/lib/refino.mjs','despacharRefino'],
}
// Abertura, autorização e planejamento comparados com suas responsabilidades reais.
const detalhesComandos = {
 contexto:['Parcial','`lerExecucao` identifica estado; registro da sessão condutora não está integrado.', 'motor-core/lib/estado.mjs','lerExecucao'],
 gravarSaidaDetalhada:['Parcial','Logs de despachos e gate existem; formato histórico consolidado por comando não foi portado.'],
 marcarValvulas:['Parcial','`registrarValvulas` existe isoladamente; propagação e certificado do ciclo faltam.', 'motor-core/lib/valvulas.mjs','registrarValvulas'],
 provaDoHumano:['Ausente','Não há verificação de autoria humana por transcript Codex.'],
 FORMATO_DA_APROVACAO_DO_PLANO:['Não transportado','Frase de aprovação da origem foi substituída parcialmente por assinatura de chave; autoria humana não é comprovada.'],
 FORMATO_DA_AUTORIZACAO:['Não equivalente','Texto e teto faturado da origem não têm equivalente verificável no Codex CLI.'],
 lerAutorizacaoDoLaco:['Ausente','Não há leitura integrada da autorização do laço.'],
 lerAprovacaoDoPlano:['Parcial','Assinatura do rascunho usa chave; não lê nem autentica frase no transcript.', 'motor-core/lib/plano-codex.mjs','aprovarRascunhoAssinado'],
 autorizacaoVigente:['Ausente','Vigência de autorização para laço não está implementada.'],
 autorizarLaco:['Ausente','Não há comando integrado de autorização e execução do laço.'],
 FORMATO_DA_AUTOAPROVACAO:['Não transportado','Frase de autoaprovação da origem não é contrato do fluxo Codex.'],
 FORMATO_DA_AUTOAPROVACAO_COM_TETO:['Não equivalente','Não existe teto faturado verificável equivalente.'],
 lerAutoaprovacao:['Ausente','Não há leitura de autoaprovação equivalente.'],
 autoaprovacaoLigada:['Ausente','Não há política de autoaprovação integrada.'],
 autoaprovacaoNoCertificado:['Ausente','Certificado de autoaprovação não está implementado.'],
 projetistasDoElenco:['Parcial','`lerElenco` expõe especialistas; a lista de projetistas não comprova fechamento de Desenhar.', 'motor-core/lib/despacho.mjs','lerElenco'],
 assumirContrato:['Ausente','Assunção do contrato do desenho e sua prova não estão integradas.'],
 linhaDaAutoaprovacao:['Ausente','Não há apresentação equivalente da autoaprovação.'],
 autoaprovar:['Ausente','Comando de autoaprovação não foi portado.'],
 ramoAtual:['Parcial','`runGit` consulta branch no fluxo Codex; assinatura e tratamento de HEAD destacado diferem.', 'motor-core/lib/git.mjs','runGit'],
 SOBRE_O_INDICE:['Adaptado parcialmente','Abertura Codex reconhece `:indice` e fixa a árvore; fecho sem commit continua pendente.', 'motor-core/lib/abrir-codex.mjs','abrirExecucaoCodex'],
 semCommit:['Parcial','O estado Codex registra `baseOrigem` e revalida HEAD; política de fecho sem commit não existe.'],
 entregaDeclarada:['Parcial','`escopoDaEntrega` lê declaração; uso no fecho integrado falta.', 'motor-core/lib/evidencias.mjs','escopoDaEntrega'],
 escopoDe:['Diferente','Gate Codex captura a árvore completa; sem equivalente de escopo de certificação da origem.', 'motor-core/lib/gate-codex.mjs','capturarDiffGate'],
 pathspecDaEntrega:['Diferente','Captura do gate usa árvore completa; paridade de pathspec da origem não foi demonstrada.', 'motor-core/lib/gate-codex.mjs','capturarDiffGate'],
 diffDaEntrega:['Parcial','`capturarDiffGate` compara árvore e base; não implementa todas as opções do comando histórico.', 'motor-core/lib/gate-codex.mjs','capturarDiffGate'],
 dicaDaBase:['Ausente','Não há mensagem equivalente para cada modalidade de base indisponível.'],
 conferenciaDoArbitro:['Ausente','Conferência de árvore certificada pelo árbitro depende de certificado ainda ausente.'],
 sujoForaDaEntrega:['Ausente','Regra histórica de arquivos sujos fora da entrega não está integrada ao fecho.'],
 previstosDaExecucao:['Parcial','Microtasks do plano fornecem arquivos previstos; cálculo histórico incluindo reparos não é equivalente.'],
 foraDosPrevistos:['Parcial','Despacho recusa write set excedido; verificação histórica da entrega completa e reparos falta.', 'motor-core/lib/despacho-codex.mjs','despacharMicrotaskIsolada'],
 microtasksDaExecucao:['Parcial','Checkpoint contém tentativas e reparos vinculados; formato e regras históricas diferem.'],
 microtaskDeReparo:['Parcial','Reparo usa a microtask aplicada e sua revisão; não cria o mesmo objeto histórico.', 'motor-core/lib/despacho-codex.mjs','prepararProximaMicrotask'],
 microtasksAfetadas:['Ausente','Invalidação seletiva após trabalho externo não está integrada ao ciclo.'],
 planoDaExecucao:['Parcial','`assinaturaDoPlanoVigente` verifica hash e assinatura; o contrato da origem não é idêntico.', 'motor-core/lib/plano-codex.mjs','assinaturaDoPlanoVigente'],
 abrir:['Parcial','`abrirExecucaoCodex` fixa base e estado; substituição da abertura e ciclo completo faltam.', 'motor-core/lib/abrir-codex.mjs','abrirExecucaoCodex'],
 esqueleto:['Parcial','`planoEsqueleto` existe; comando histórico e descoberta completa não estão integrados.', 'motor-core/lib/esqueleto.mjs','planoEsqueleto'],
 aprovarPlano:['Parcial','`aprovarRascunhoAssinado` valida rascunho e assinatura; não prova autoria nem implementa revisão de plano.', 'motor-core/lib/plano-codex.mjs','aprovarRascunhoAssinado'],
}
Object.assign(detalhesComandos, {
 fasesSemMicrotask:['Parcial','`diagnosticarFasesCodex` mostra candidatas; não verifica a cobertura histórica exigida no fecho.', 'motor-core/lib/fases-codex.mjs','diagnosticarFasesCodex'],
 microtasksQueCobrem:['Parcial','Candidatas por papel ou especialista são diagnósticas, sem afirmar cobertura de fase.', 'motor-core/lib/fases-codex.mjs','diagnosticarFasesCodex'],
 fasesCobertasPelasMicrotasks:['Ausente','Cobertura verificada e reauditoria de fases não estão integradas.'],
 ehLeitura:['Parcial','`prepararProximaMicrotask` combina escopo do plano e do elenco; não expõe a mesma função.', 'motor-core/lib/despacho-codex.mjs','prepararProximaMicrotask'],
 tabelasDoPedido:['Parcial','Despacho escritor inclui tabelas; contrato de consumidor e desenho histórico não estão completos.', 'motor-core/lib/despacho-codex.mjs','prepararProximaMicrotask'],
 gatilhoDoConsumidor:['Ausente','Gatilho persistido do contrato do consumidor não está ligado ao despacho Codex.'],
 ehDesenho:['Ausente','Não existe comando integrado equivalente para fase Desenhar.'],
 recusaPorTentativaInterrompida:['Parcial','Intenção durável e recuperação reconhecem despacho interrompido; fluxo geral de interrupção é distinto.', 'motor-core/lib/despacho-codex.mjs','recuperarIntegracaoCodex'],
 proxima:['Parcial','`prepararProximaMicrotask` valida plano e checkpoint; não reproduz toda a orquestração histórica.', 'motor-core/lib/despacho-codex.mjs','prepararProximaMicrotask'],
 MAX_RECUSAS_DO_VERMELHO:['Ausente','Limite histórico de recusas do vermelho não está integrado ao laço.'],
 exigeVermelho:['Parcial','Despacho verifica provador e dependência; equivalência de todas as condições históricas não foi demonstrada.', 'motor-core/lib/vermelho.mjs','provaAntesDoCodigo'],
 NOTA_DO_VERMELHO_DE_IMPORT:['Parcial','`alertasDoVermelho` fornece alerta ao gate preliminar; não substitui revisão do teste.', 'motor-core/lib/alertas-vermelho.mjs','alertasDoVermelho'],
 encerrarMicrotask:['Parcial','`concluirMicrotaskCodex` exige revisão e pré-checagem; não fecha fases históricas.', 'motor-core/lib/despacho-codex.mjs','concluirMicrotaskCodex'],
 precisaDeLente:['Diferente','Toda proposta escritora exige revisão Codex; seleção de lente por risco não é equivalente.', 'motor-core/lib/despacho-codex.mjs','revisarMicrotaskAplicada'],
 registrarLentesDaOnda:['Ausente','Registro de lentes por onda paralela não está integrado.'],
 aprovarSemMudanca:['Ausente','Aprovação automática de lente sem diff não foi portada.'],
 oQueVemDepois:['Ausente','Contexto histórico de tarefas posteriores não foi demonstrado no pedido da lente.'],
 voltaSemDiff:['Ausente','Classificação histórica de rodada de lente sem diff não foi portada.'],
 registrarNotaDaLente:['Ausente','Notas de lentes históricas não são registradas pelo ciclo Codex.'],
 linhasDasNotasDasLentes:['Ausente','Apresentação de notas de lentes históricas não foi portada.'],
 FOCO_DO_REFINO:['Parcial','`GARANTIAS_DO_REFINO` fornece orientação; a lente pós-refino não está integrada.', 'motor-core/lib/refino.mjs','GARANTIAS_DO_REFINO'],
 lenteDoRefino:['Ausente','Lente pós-refino e reparo imediato não estão ligados ao ciclo.'],
 lenteDoPasso:['Ausente','Lente de fase e reparo antes da fase seguinte não estão integrados.'],
 lente:['Parcial','`revisarMicrotaskAplicada` despacha revisão vinculada à proposta; não cobre todas as modalidades históricas.', 'motor-core/lib/despacho-codex.mjs','revisarMicrotaskAplicada'],
 reconciliar:['Ausente','Reconciliação autorizada da árvore externa não está implementada.'],
 linhasDoTetoDaEntrega:['Parcial','`conferirTetoDeArquivos` existe; aplicação completa do teto no fecho falta.', 'motor-core/lib/escopo-da-entrega.mjs','conferirTetoDeArquivos'],
 revisaoHumana:['Ausente','Não há revisão humana integrada com autoria verificada.'],
 exigirRevisaoHumana:['Ausente','A guarda de autoria humana no ciclo não está implementada.'],
 exigirAvalAssinado:['Parcial','Assinatura de árvore existe isoladamente; exigência no fecho não está integrada.', 'motor-core/lib/aval-codex.mjs','conferirAvalCodex'],
 assinarRevisaoHumana:['Parcial','`assinarArvoreCodex` vincula chave e árvore; posse da chave não prova autoria humana.', 'motor-core/lib/aval-codex.mjs','assinarArvoreCodex'],
 evidencias:['Parcial','`coletarEvidenciaCodex` executa critérios e verifica vínculos; não certifica a execução.', 'motor-core/lib/evidencia-codex.mjs','coletarEvidenciaCodex'],
 NAO_PAGUE_O_ZAMBOT:['Diferente','Gate preliminar exige evidência vigente; a frase e válvula da origem não foram portadas.'],
 fechoVaiRecusar:['Parcial','Coleta bloqueia verificadores ausentes; decisão de fecho integral não existe.', 'motor-core/lib/evidencia-codex.mjs','coletarEvidenciaCodex'],
 fechoVaiRecusarAntesDoGate:['Parcial','Gate preliminar exige evidência aprovada; não implementa a consulta histórica antes do gate final.', 'motor-core/lib/gate-execucao.mjs','executarGateDaExecucao'],
 falhasDoVerde:['Parcial','`verificarVerdeFinal` retorna falhas estruturadas; reparo automático e texto histórico não existem.', 'motor-core/lib/evidencia-codex.mjs','verificarVerdeFinal'],
 falhasDasTabelas:['Parcial','`conferirRequisitosETabelasCodex` reporta faltas; regras completas de fecho não estão integradas.', 'motor-core/lib/evidencia-codex.mjs','conferirRequisitosETabelasCodex'],
 refazerVermelho:['Parcial','`refazerVermelhoCodex` refaz prova e exige revisão; reabertura do plano e fecho faltam.', 'motor-core/lib/refazer-vermelho-codex.mjs','refazerVermelhoCodex'],
 toolsSemCobertura:['Adaptado parcialmente','`avaliarCoberturaDeTools` distingue planejados, substituições e faltas; fecho integral falta.', 'motor-core/lib/derivados.mjs','avaliarCoberturaDeTools'],
 toolsDoPlanoSemCobertura:['Parcial','`toolsParaArquivos` deriva verificadores previstos; seleção completa de perfis e fecho faltam.', 'motor-core/lib/tools-obrigatorias-codex.mjs','toolsParaArquivos'],
});
const saida=['# Interfaces dos comandos da origem','','Origem: commit `'+pin+'`. Gerado por `node tools/auditar-comandos-interfaces.mjs --origem <checkout> --saida docs/auditoria-comandos-interfaces.md`.','','Cada export é relacionado à declaração de origem. Correspondências por nome são apenas pistas textuais; adaptações inspecionadas cobrem somente parte da responsabilidade. Ausência de nome não comprova ausência funcional, e nenhuma linha certifica o ciclo. Consulte [auditoria do ciclo](auditoria-ciclo.md) e [comparação dos exports](auditoria-exports.md).','','| Interface na origem | Classificação | Evidência no destino |','| --- | --- | --- |']
let total=0, associados=0, nomes=0, detalhados=0, principais=0
for(const arquivo of ['comandos.mjs','comandos-cadeia.mjs']) {
 const fonte=readFileSync(join(origem,'hii/lib',arquivo),'utf8'), ast=parse(fonte,{sourceType:'module'}).program.body
 const linhas=new Map()
 for(const n of ast){if(n.type!=='ExportNamedDeclaration')continue;const d=n.declaration
  if(d?.type==='VariableDeclaration')for(const v of d.declarations){if(v.id.type!=='Identifier')throw new Error('padrão de export não suportado');linhas.set(v.id.name,n.loc.start.line)}
  else if(d?.id?.name)linhas.set(d.id.name,n.loc.start.line)
  for(const x of n.specifiers??[])linhas.set(x.exported.name??x.exported.value,n.loc.start.line)
 }
 const exports=exportacoes(fonte)
 for(const nome of [...exports.keys()].sort()){
  const linha=linhas.get(nome);if(!linha)throw new Error(`sem localização ${arquivo}:${nome}`)
  const chave=`${arquivo}:${nome}`, manual=conhecidos[chave], iguais=locais.filter(x=>x.nome===nome)
  let tipo, evid
  const detalhe=arquivo==='comandos-cadeia.mjs' ? detalhesCadeia[nome] : detalhesComandos[nome]
  if(detalhe){if(detalhe[2]&&!locais.some(x=>x.path===detalhe[2]&&x.nome===detalhe[3]))throw new Error(`evidência ausente: ${chave}`);tipo=detalhe[0];evid=detalhe[1];if(arquivo==='comandos-cadeia.mjs')detalhados++;else principais++}
  else if(manual){if(!locais.some(x=>x.path===manual[0]&&x.nome===manual[1]))throw new Error(`adaptação ausente: ${chave}`);tipo='Adaptação parcial identificada';evid=`\`${manual[0]}:${manual[1]}\`; integração ou contrato completo não comprovados`;associados++}
  else if(iguais.length){tipo='Mesmo nome em outro módulo';evid=iguais.map(x=>`\`${x.path}:${x.nome}\``).join(', ')+'; comportamento não comparado';nomes++}
  else {tipo='Sem correspondência identificada';evid='Ausência de export de mesmo nome; busca de substituição funcional pendente'}
  saida.push(`| [\`${chave}\`](https://github.com/rafaelvpolan/hii-claude/blob/${pin}/hii/lib/${arquivo}#L${linha}) | ${tipo} | ${evid} |`);total++
 }
}
saida.push('',`Total: ${total} interfaces; ${detalhados} de orquestração e ${principais} do módulo principal analisadas individualmente; ${associados} outras adaptações parciais inspecionadas; ${nomes} com mesmo nome em outro módulo. As demais não têm correspondência identificada.`, '')
writeFileSync(resolve(args[3]),saida.join('\n'))
console.log(`Comandos: ${total} interfaces; ${detalhados} análises de cadeia; ${principais} do módulo principal; ${associados} outras adaptações parciais; ${nomes} nomes coincidentes`)
