#!/usr/bin/env node
import { mkdtempSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { registrarRascunhoCodex, mostrarRascunhoCodex, aprovarRascunhoAssinado, assinaturaDoPlanoVigente } from '../motor-core/lib/plano-codex.mjs'
import { concluirExecucaoCodex, fechoExecucaoVigente } from '../motor-core/lib/fecho-execucao-codex.mjs'
import { proporContratosDoRascunho, recuperarDesenhoContratos } from '../motor-core/lib/desenho-contratos-codex.mjs'
import { concluirMicrotaskCodex, despacharMicrotaskIsolada, integrarPropostaCodex, prepararProximaMicrotask, recuperarIntegracaoCodex, revisarMicrotaskAplicada } from '../motor-core/lib/despacho-codex.mjs'
import { coletarEvidenciaCodex, evidenciaCodexVigente } from '../motor-core/lib/evidencia-codex.mjs'
import { diagnosticarFasesCodex } from '../motor-core/lib/fases-codex.mjs'
import { medirSessaoDaTentativa, medirTentativasRegistradas } from '../motor-core/lib/medicao-sessao-codex.mjs'
import { refazerVermelhoCodex } from '../motor-core/lib/refazer-vermelho-codex.mjs'
import { assinarAvalDaExecucao, avalDaExecucaoVigente } from '../motor-core/lib/aval-execucao-codex.mjs'
import { definirChave } from '../motor-core/lib/chave-humana.mjs'
import { abrirExecucaoCodex } from '../motor-core/lib/abrir-codex.mjs'
import { executarGateCodex } from '../motor-core/lib/gate-codex.mjs'
import { executarGateDaExecucao, gateDaExecucaoVigente, recuperarGateInterrompido } from '../motor-core/lib/gate-execucao.mjs'
import { decidirPeloVeredito, idsDeCorrecao } from '../motor-core/lib/zambot.mjs'
import { escreverAtomico } from '../motor-core/lib/evidencias.mjs'
import { recomendar } from '../lib/modo.mjs'
import { validarArgumentos } from '../motor-core/lib/argv.mjs'
import { raizDoRepo } from '../motor-core/lib/git.mjs'
import { arquivoDaBase, registrar, relatarBase } from '../motor-core/lib/base.mjs'
const [comando, ...args] = process.argv.slice(2)
const uso = 'Uso: node bin/hii.mjs modo "objetivo" [--arquivos caminho1,caminho2] [--json] | base [nota "chave" "texto"] | gate --base <sha> --objetivo "texto" | gate --execucao <id> | gate --verificar <id> | abrir "objetivo" [--sobre <base|:indice>] | rascunho --execucao <id> --arquivo <json> | rascunho --mostrar <id> | desenhar-contratos --execucao <id> | chave definir | aval --assinar <id> | aval --verificar <id> | plano --assinar <id> --hash <sha256> | plano --verificar <id> | proxima --execucao <id> | despachar --execucao <id> [--reparo] | integrar --execucao <id> | recuperar --execucao <id> | recuperar --gate <id> | recuperar --desenho <id> | revisar-microtask --execucao <id> | feito --execucao <id> | evidencias --execucao <id> | evidencias --verificar <id> | concluir-execucao --execucao <id> | concluir-execucao --verificar <id> | fases --execucao <id> | vermelho --refazer <id> --microtask <id> | medicao --execucao <id> [--tentativa <id>] [--sessoes <diretorio>]'
try {
  if (!['modo', 'base', 'gate', 'abrir', 'rascunho', 'desenhar-contratos', 'chave', 'aval', 'plano', 'proxima', 'despachar', 'integrar', 'recuperar', 'revisar-microtask', 'feito', 'evidencias', 'concluir-execucao', 'fases', 'vermelho', 'medicao'].includes(comando)) throw new Error(uso)
  if (comando === 'concluir-execucao') {
    if (args.length !== 2 || !['--execucao','--verificar'].includes(args[0]) || !args[1]) throw new Error('uso: concluir-execucao --execucao <id> | concluir-execucao --verificar <id>')
    const raiz=await raizDoRepo(process.cwd())
    if(args[0]==='--verificar'){const vigente=await fechoExecucaoVigente({raiz,id:args[1]});console.log(JSON.stringify({id:args[1],vigente,certificada:false},null,2));if(!vigente)process.exitCode=1}
    else console.log(JSON.stringify(await concluirExecucaoCodex({raiz,id:args[1]}),null,2))
  } else if (comando === 'desenhar-contratos') {
    if (args.length !== 2 || args[0] !== '--execucao' || !args[1]) throw new Error('uso: desenhar-contratos --execucao <id>')
    const raiz = await raizDoRepo(process.cwd()), dirLog = mkdtempSync(join(tmpdir(), 'hii-desenho-contratos-'))
    console.log(JSON.stringify(await proporContratosDoRascunho({raiz,id:args[1],dirLog}), null, 2))
  } else if (comando === 'medicao') {
    if (args[0] !== '--execucao' || !args[1]) throw new Error('uso: medicao --execucao <id> [--tentativa <id>] [--sessoes <diretorio>]')
    const opcoes = new Map()
    for (let i=2;i<args.length;i+=2) {
      if (!['--tentativa','--sessoes'].includes(args[i]) || !args[i+1] || args[i+1].startsWith('--') || opcoes.has(args[i])) throw new Error('opções de medição inválidas')
      opcoes.set(args[i],args[i+1])
    }
    const raiz = await raizDoRepo(process.cwd()), diretorio = opcoes.get('--sessoes')
    const resultado = opcoes.has('--tentativa') ? medirSessaoDaTentativa({raiz,id:args[1],tentativaId:opcoes.get('--tentativa'),diretorio}) : medirTentativasRegistradas({raiz,id:args[1],diretorio})
    console.log(JSON.stringify({ ...resultado, aviso: resultado.gate ? 'Tentativas, desenhos e gate são apresentados separadamente; não incluem condutora, sessões filhas ou falhas não registradas e não representam cobrança da assinatura.' : 'Medição restrita à tentativa indicada; não inclui condutora, gate, filhos ou falhas não registradas e não representa cobrança da assinatura.' }, null, 2))
    if (!resultado.usoPorModelo) process.exitCode = 1
  } else if (comando === 'aval') {
    if (args.length !== 2 || !['--assinar','--verificar'].includes(args[0]) || !args[1]) throw new Error('uso: aval --assinar <id> | aval --verificar <id>')
    const raiz = await raizDoRepo(process.cwd())
    const resultado = args[0] === '--assinar' ? await assinarAvalDaExecucao({raiz,id:args[1]}) : { vigente:await avalDaExecucaoVigente({raiz,id:args[1]}) }
    console.log(JSON.stringify({ ...resultado, aviso:'Assinatura de chave não comprova autoria humana nem certifica a execução.' }, null, 2))
    if (args[0] === '--verificar' && !resultado.vigente) process.exitCode = 1
  } else if (comando === 'vermelho') {
    if (args.length !== 4 || args[0] !== '--refazer' || !args[1] || args[2] !== '--microtask' || !args[3]) throw new Error('uso: vermelho --refazer <id> --microtask <id>')
    const raiz = await raizDoRepo(process.cwd())
    console.log(JSON.stringify(await refazerVermelhoCodex({ raiz, id: args[1], microtask: args[3] }), null, 2))
  } else if (comando === 'fases') {
    if (args.length !== 2 || args[0] !== '--execucao' || !args[1]) throw new Error('uso: fases --execucao <id>')
    const raiz = await raizDoRepo(process.cwd())
    console.log(JSON.stringify(await diagnosticarFasesCodex({ raiz, id: args[1] }), null, 2))
  } else if (comando === 'evidencias') {
    if (args.length !== 2 || !['--execucao', '--verificar'].includes(args[0]) || !args[1]) throw new Error('uso: evidencias --execucao <id> | evidencias --verificar <id> | fases --execucao <id> | vermelho --refazer <id> --microtask <id>')
    const raiz = await raizDoRepo(process.cwd())
    if (args[0] === '--verificar') {
      const vigente = await evidenciaCodexVigente({ raiz, id: args[1] })
      console.log(JSON.stringify({ execucao: args[1], vigente, certificada: false, aviso: 'Vigência do relatório não comprova a qualidade dos testes nem certifica o ciclo.' }, null, 2))
      if (!vigente) process.exitCode = 1
    } else {
      const resultado = await coletarEvidenciaCodex({ raiz, id: args[1] })
      console.log(JSON.stringify(resultado, null, 2))
      if (!resultado.aprovado) process.exitCode = 1
    }
  } else if (comando === 'revisar-microtask' || comando === 'feito') {
    if (args.length !== 2 || args[0] !== '--execucao' || !args[1]) throw new Error(`uso: ${comando} --execucao <id>`)
    const raiz = await raizDoRepo(process.cwd())
    const resultado = comando === 'feito' ? await concluirMicrotaskCodex({ raiz, id: args[1] }) :
      await revisarMicrotaskAplicada({ raiz, id: args[1], dirLog: mkdtempSync(join(tmpdir(), 'hii-lente-')) })
    console.log(JSON.stringify(resultado, null, 2))
    if (comando === 'revisar-microtask' && (resultado.revisao.veredito.verdict !== 'APPROVED' || resultado.revisao.decisao.acao !== 'seguir')) process.exitCode = 1
  } else if (comando === 'integrar' || comando === 'recuperar') {
    if (args.length !== 2 || !args[1] || (args[0] !== '--execucao' && !(comando === 'recuperar' && ['--gate','--desenho'].includes(args[0])))) throw new Error(`uso: ${comando} --execucao <id>${comando === 'recuperar' ? ' | recuperar --gate <id> | recuperar --desenho <id>' : ''}`)
    const raiz = await raizDoRepo(process.cwd())
    const resultado = args[0] === '--gate' ? await recuperarGateInterrompido({ raiz, id: args[1] }) : args[0] === '--desenho' ? await recuperarDesenhoContratos({ raiz, id: args[1] }) : comando === 'integrar' ? await integrarPropostaCodex({ raiz, id: args[1] }) : await recuperarIntegracaoCodex({ raiz, id: args[1] })
    console.log(JSON.stringify(['--gate','--desenho'].includes(args[0]) ? resultado : { ...resultado, aviso: 'A microtask ainda não está concluída; evidência e revisão permanecem pendentes.' }, null, 2))
  } else if (comando === 'despachar') {
    if (!(args.length === 2 || args.length === 3 && args[2] === '--reparo') || args[0] !== '--execucao' || !args[1]) throw new Error('uso: despachar --execucao <id> [--reparo]')
    const raiz = await raizDoRepo(process.cwd()), dirLog = mkdtempSync(join(tmpdir(), 'hii-despacho-'))
    const proposta = await despacharMicrotaskIsolada({ raiz, id: args[1], dirLog, reparo: args[2] === '--reparo' })
    console.log(JSON.stringify({ ...proposta, aviso: proposta.tipo === 'leitura' ? 'Leitura concluída; resultado não constitui revisão nem aprovação da entrega.' : 'Proposta isolada; não foi aplicada, verificada nem concluída.' }, null, 2))
  } else if (comando === 'proxima') {
    if (args.length !== 2 || args[0] !== '--execucao' || !args[1]) throw new Error('uso: proxima --execucao <id>')
    const raiz = await raizDoRepo(process.cwd())
    const preparada = await prepararProximaMicrotask({ raiz, id: args[1] })
    console.log(JSON.stringify({ ...preparada, aviso: 'Preparação somente; nenhum especialista foi despachado.' }, null, 2))
  } else if (comando === 'chave') {
    if (args.length !== 1 || args[0] !== 'definir') throw new Error('uso: chave definir')
    console.log(await definirChave())
  } else if (comando === 'plano') {
    const assinar = args.length === 4 && args[0] === '--assinar' && args[1] && args[2] === '--hash' && args[3]
    const verificar = args.length === 2 && args[0] === '--verificar' && args[1]
    if (!assinar && !verificar) throw new Error('uso: plano --assinar <id> --hash <sha256> | plano --verificar <id>')
    const raiz = await raizDoRepo(process.cwd())
    if (assinar) console.log(JSON.stringify(await aprovarRascunhoAssinado({ raiz, id: args[1], hash: args[3] }), null, 2))
    else {
      const vigente = assinaturaDoPlanoVigente({ raiz, id: args[1] })
      console.log(JSON.stringify({ execucao: args[1], vigente, aviso: 'A assinatura comprova posse da chave; não comprova identidade humana nem autoriza despacho.' }, null, 2))
      if (!vigente) process.exitCode = 1
    }
  } else if (comando === 'rascunho') {
    const mostrar = args.length === 2 && args[0] === '--mostrar' && args[1]
    const registrar = args.length === 4 && args[0] === '--execucao' && args[1] && args[2] === '--arquivo' && args[3]
    if (!mostrar && !registrar) throw new Error('uso: rascunho --execucao <id> --arquivo <json> | rascunho --mostrar <id>')
    const raiz = await raizDoRepo(process.cwd())
    if (mostrar) console.log(JSON.stringify(await mostrarRascunhoCodex({ raiz, id: args[1] }), null, 2))
    else {
      if (statSync(args[3]).size > 2 * 1024 * 1024) throw new Error('arquivo de rascunho excede 2 MiB')
      const plano = JSON.parse(readFileSync(args[3], 'utf8'))
      console.log(JSON.stringify(await registrarRascunhoCodex({ raiz, id: args[1], plano }), null, 2))
    }
  } else if (comando === 'abrir') {
    if (!(args.length === 1 || args.length === 3 && args[1] === '--sobre' && args[2])) throw new Error('uso: abrir "objetivo" [--sobre <base|:indice>]')
    console.log(JSON.stringify(await abrirExecucaoCodex(process.cwd(), args[0], args[2] ?? ''), null, 2))
  } else if (comando === 'gate') {
    const isolado = args.length === 4 && args[0] === '--base' && args[2] === '--objetivo' && args[3]?.trim()
    const execucao = args.length === 2 && args[0] === '--execucao' && args[1]
    const verificar = args.length === 2 && args[0] === '--verificar' && args[1]
    if (!isolado && !execucao && !verificar) throw new Error('uso: gate --base <sha> --objetivo "texto" | gate --execucao <id> | gate --verificar <id> | abrir "objetivo" [--sobre <base|:indice>] | rascunho --execucao <id> --arquivo <json>')
    const raiz = await raizDoRepo(process.cwd())
    if (verificar) {
      const vigente = await gateDaExecucaoVigente({ raiz, id: args[1] })
      console.log(JSON.stringify({ execucao: args[1], vigente, aviso: 'Vigência do gate não substitui aval humano, evidência ou certificado.' }, null, 2))
      if (!vigente) process.exitCode = 1
    } else {
      const dirLog = mkdtempSync(join(tmpdir(), 'hii-gate-'))
      const r = execucao
        ? await executarGateDaExecucao({ raiz, id: args[1], spec: { id: 'lattes' }, dirLog })
        : await executarGateCodex({ raiz, base: args[1], objetivo: args[3], spec: { id: 'lattes' }, dirLog, rotulo: `gate-${randomUUID()}`, limite: 60000, maxLotes: 4 })
      const decisao = execucao ? r.decisao : decidirPeloVeredito({ zambot: { voltas: 0, ultimaAssinatura: '' } }, r.veredito, { aceitaAberto: false, correcao: idsDeCorrecao(r.veredito, r.classesCorrecao) })
      const registro = join(dirLog, 'resultado.json')
      const relatorio = { versao: 1, instante: new Date().toISOString(), ...(execucao ? { execucao: args[1], preliminar: r.preliminar, alertas: r.alertas } : {}), decisao, aviso: 'Revisão do gate; não é aval humano, evidência ou certificado do ciclo.', arvore: r.arvore, fingerprint: r.fingerprint, baseArvore: r.baseArvore, veredito: r.veredito, cobertura: r.cobertura, custoDosDespachos: r.custoDosDespachos, logs: dirLog, registro, despachos: r.despachos, despachoConjunto: r.despachoConjunto }
      escreverAtomico(registro, `${JSON.stringify(relatorio, null, 2)}\n`)
      console.log(JSON.stringify(relatorio, null, 2))
      if (r.veredito.verdict !== 'APPROVED' || decisao.acao !== 'seguir' || r.veredito.coberturaIncompleta) process.exitCode = 1
    }
  } else if (validarArgumentos(comando, args).ajuda) console.log(uso)
  else if (comando === 'base') {
    if (args.includes('--payload')) throw new Error('base --payload exige contexto de execução ainda não integrado')
    const raiz = await raizDoRepo(process.cwd())
    if (args.length === 0) console.log(relatarBase(raiz))
    else if (args[0] === 'nota' && args.length >= 3 && args[1].trim() && args.slice(2).join(' ').trim()) {
      const chave = args[1].trim(), texto = args.slice(2).join(' ').trim()
      registrar(raiz, { tipo: 'nota', chave, texto })
      console.log(`anotado: ${chave}\n${arquivoDaBase(raiz)}`)
    } else throw new Error('uso: base [nota "chave" "texto"]')
  } else {
    const i = args.indexOf('--arquivos')
    if (i !== -1 && args.lastIndexOf('--arquivos') !== i) throw new Error('--arquivos deve ser informado uma vez')
    const arquivos = i < 0 ? [] : args.splice(i, 2)[1].split(',').filter(Boolean)
    const j = args.indexOf('--json'); if (j >= 0) args.splice(j, 1)
    if (!args.join(' ').trim()) throw new Error(uso)
    console.log(JSON.stringify(recomendar(args.join(' '), arquivos), null, 2))
  }
} catch (e) { console.error(e.message); if (e.log) console.error(`log: ${e.log}`); process.exitCode = 2 }
