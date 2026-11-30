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
const saida=['# Interfaces dos comandos da origem','','Origem: commit `'+pin+'`. Gerado por `node tools/auditar-comandos-interfaces.mjs --origem <checkout> --saida docs/auditoria-comandos-interfaces.md`.','','Cada export é relacionado à declaração de origem. Correspondências por nome são apenas pistas textuais; adaptações inspecionadas cobrem somente parte da responsabilidade. Ausência de nome não comprova ausência funcional, e nenhuma linha certifica o ciclo. Consulte [auditoria do ciclo](auditoria-ciclo.md) e [comparação dos exports](auditoria-exports.md).','','| Interface na origem | Classificação | Evidência no destino |','| --- | --- | --- |']
let total=0, associados=0, nomes=0, detalhados=0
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
  const detalhe=arquivo==='comandos-cadeia.mjs' ? detalhesCadeia[nome] : null
  if(detalhe){if(detalhe[2]&&!locais.some(x=>x.path===detalhe[2]&&x.nome===detalhe[3]))throw new Error(`evidência ausente: ${chave}`);tipo=detalhe[0];evid=detalhe[1];detalhados++}
  else if(manual){if(!locais.some(x=>x.path===manual[0]&&x.nome===manual[1]))throw new Error(`adaptação ausente: ${chave}`);tipo='Adaptação parcial identificada';evid=`\`${manual[0]}:${manual[1]}\`; integração ou contrato completo não comprovados`;associados++}
  else if(iguais.length){tipo='Mesmo nome em outro módulo';evid=iguais.map(x=>`\`${x.path}:${x.nome}\``).join(', ')+'; comportamento não comparado';nomes++}
  else {tipo='Sem correspondência identificada';evid='Ausência de export de mesmo nome; busca de substituição funcional pendente'}
  saida.push(`| [\`${chave}\`](https://github.com/rafaelvpolan/hii-claude/blob/${pin}/hii/lib/${arquivo}#L${linha}) | ${tipo} | ${evid} |`);total++
 }
}
saida.push('',`Total: ${total} interfaces; ${detalhados} de orquestração analisadas individualmente; ${associados} outras adaptações parciais inspecionadas; ${nomes} com mesmo nome em outro módulo. As demais não têm correspondência identificada.`, '')
writeFileSync(resolve(args[3]),saida.join('\n'))
console.log(`Comandos: ${total} interfaces; ${detalhados} análises de cadeia; ${associados} outras adaptações parciais; ${nomes} nomes coincidentes`)
