import { perfilArena } from '../arena/codex/perfil.mjs'
import { realpathSync } from 'node:fs'
import { estimarEquivalenteApi } from './custos.mjs'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const TEMPO_BASE_DO_AGENTE_MS = 900000
export const LIMITE_SAIDA_BYTES = 8 * 1024 * 1024
export const LIMITE_ERRO_BYTES = 1024 * 1024
const FATOR_EFFORT = Object.freeze({ minimal: 1, low: 1, medium: 1, high: 2.5, xhigh: 3 })
export function tempoLimiteDoAgente(effort, env = process.env, pedido) {
  const valor = pedido ?? (env.MOTOR_AGENTE_TIMEOUT_MS === '' ? undefined : env.MOTOR_AGENTE_TIMEOUT_MS)
  if (valor !== undefined && valor !== null) {
    const numero = Number(valor)
    if ((typeof valor !== 'string' && typeof valor !== 'number') || !Number.isSafeInteger(numero) || numero < 1 || numero > 2147483647) throw new Error('tempo limite do agente inválido')
    return numero
  }
  return Math.round(TEMPO_BASE_DO_AGENTE_MS * (FATOR_EFFORT[effort] ?? 1))
}

// Codex usa políticas de sandbox por processo. Não equivale à lista de ferramentas do Claude.
export function despacharCodex(req, { bin = process.env.HII_CODEX_BIN || 'codex', env = process.env } = {}) {
  const inicio = Date.now()
  const redigir = valor => {
    let texto = String(valor ?? '')
    for (const [nome, segredo] of Object.entries(env)) if (/TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY/i.test(nome) && typeof segredo === 'string' && segredo.length >= 6) texto = texto.replaceAll(segredo, '[REDACTED]')
    return texto.replace(/(Bearer\s+)\S+/gi, '$1[REDACTED]').replace(/((?:token|password|secret|api[_-]?key)\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED]')
  }
  const sanear = (v, chave = '') => {
    if (typeof v === 'string') return /(?:token|password|secret|api[_-]?key|private[_-]?key)/i.test(chave) ? '[REDACTED]' : redigir(v)
    if (Array.isArray(v)) return v.map(x => sanear(x))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k,x]) => [k,sanear(x,k)]))
    return v
  }
  const logSeguro = stream => stream.split('\n').filter(Boolean).map(l => { try { return JSON.stringify(sanear(JSON.parse(l))) } catch { return redigir(l) } }).join('\n') + (stream ? '\n' : '')
  const resultado = (motivo, extra = {}) => ({ ok: false, exitCode: null, ms: Date.now() - inicio, custoUsd: null,
    turnos: 0, ferramentas: 0, texto: '', log: null, timeout: false, motivo, sessionId: null,
    initFerramentas: null, usage: null, modelUsage: null, negacoes: [], terminalReason: null,
    resultados: [], estruturado: undefined, avisos: [], ...extra })
  if (process.platform === 'win32') return Promise.resolve(resultado('contenção da árvore de processos não suportada neste sistema'))
  if (req.conterDescendentes && process.platform !== 'linux') return Promise.resolve(resultado('contenção por namespace exige Linux e Bubblewrap'))
  if (!['read-only', 'escreve'].includes(req.spec?.escopo)) return Promise.resolve(resultado('escopo de despacho inválido'))
  if (req.tetoUsd !== undefined && req.tetoUsd !== null) return Promise.resolve(resultado('Codex não fornece limite verificável em dólares para este despacho'))
  if (!req.raiz || !req.dirLog || !req.prompt) return Promise.resolve(resultado('raiz, dirLog e prompt são obrigatórios'))
  if (req.dirsDeLeitura?.length) return Promise.resolve(resultado('leitura de diretórios adicionais não suportada'))
  if (process.env.NODE_TEST_CONTEXT && !process.env.HII_CODEX_BIN && bin === 'codex') return Promise.resolve(resultado('testes exigem binário Codex falso explícito'))
  let flagsArena = null
  if (req.perfilArena) {
    if (req.spec.escopo !== 'escreve') return Promise.resolve(resultado('perfil da arena exige escopo escritor'))
    try {
      if (realpathSync(req.perfilArena.workspace) !== realpathSync(req.cwd ?? req.raiz)) return Promise.resolve(resultado('workspace do perfil não corresponde ao despacho'))
      flagsArena = perfilArena(req.perfilArena)
    } catch (e) { return Promise.resolve(resultado(`perfil da arena inválido: ${e.message}`)) }
  }
  const effort = req.effort ?? req.spec?.perfil?.effort ?? null
  if (effort !== null && !['minimal', 'low', 'medium', 'high', 'xhigh'].includes(effort)) return Promise.resolve(resultado('nível de raciocínio inválido'))
  let timeoutMs
  try { timeoutMs = tempoLimiteDoAgente(effort, env, req.timeoutMs) } catch (e) { return Promise.resolve(resultado(e.message)) }
  const modeloDoPerfil = req.spec?.perfil?.modelo
  const modelo = req.modelo ?? (modeloDoPerfil === 'padrao-cli-codex' ? null : modeloDoPerfil) ?? env.HII_CODEX_MODEL ?? null
  if (modelo !== null && (typeof modelo !== 'string' || !modelo.trim())) return Promise.resolve(resultado('modelo inválido'))
  mkdirSync(req.dirLog, { recursive: true })
  const tmp = mkdtempSync(join(tmpdir(), 'hii-codex-'))
  const log = join(req.dirLog, `${String(req.rotulo ?? req.spec.id ?? 'codex').replace(/[^a-zA-Z0-9_.-]/g, '_')}-${randomUUID()}.jsonl`)
  const sandbox = req.spec.escopo === 'read-only' ? 'read-only' : 'workspace-write'
  const args = ['exec', '--json', '--ephemeral', '--ignore-user-config', ...(flagsArena ?? ['--sandbox', sandbox]), '-C', req.cwd ?? req.raiz]
  if (modelo) args.push('--model', modelo)
  if (effort) args.push('-c', `model_reasoning_effort=${JSON.stringify(effort)}`)
  if (req.schema) { const arq = join(tmp, 'schema.json'); writeFileSync(arq, JSON.stringify(req.schema)); args.push('--output-schema', arq) }
  args.push('-')
  return new Promise(resolve => {
    let stream = '', erro = '', erroEntrada = '', entradaConcluida = false, temporizou = false, finalizado = false
    let bytesSaida = 0, bytesErro = 0, excesso = ''
    const programa = req.conterDescendentes ? 'bwrap' : bin
    const spawnArgs = req.conterDescendentes ? ['--unshare-pid', '--die-with-parent', '--bind', '/', '/', '--', bin, ...args] : args
    const child = spawn(programa, spawnArgs, { cwd: req.cwd ?? req.raiz, detached: true, env, stdio: ['pipe', 'pipe', 'pipe'] })
    // Grupo próprio: encerra também subprocessos que permaneceram no grupo.
    const sinalizarGrupo = sinal => { if (!child.pid) return; try { process.kill(-child.pid, sinal) } catch (e) { if (e.code !== 'ESRCH') throw e } }
    let killTimer
    const timer = setTimeout(() => { temporizou = true; sinalizarGrupo('SIGTERM'); killTimer = setTimeout(() => sinalizarGrupo('SIGKILL'), 2000); killTimer.unref() }, timeoutMs)
    const terminar = (exitCode, erroSpawn = '') => {
      if (finalizado) return; finalizado = true; clearTimeout(timer); clearTimeout(killTimer)
      sinalizarGrupo('SIGKILL')
      let erroLog = ''
      try { writeFileSync(log, logSeguro(stream) + (excesso ? JSON.stringify({type:'hii.output_limit',motivo:excesso,usoCompleto:false}) + '\n' : ''), { flag: 'wx', mode: 0o600 }) } catch (e) { erroLog = `falha ao gravar log: ${redigir(e.message)}` }
      finally { rmSync(tmp, { recursive: true, force: true }) }
      let texto = '', usage = null, usageIncompleto = false, sessionId = null, ferramentas = 0, turnos = 0, terminou = false, falhou = false, erroEvento = ''
      for (const linha of stream.split('\n')) {
        if (!linha.trim()) continue
        let ev; try { ev = JSON.parse(linha) } catch { falhou = true; continue }
        if (!ev || typeof ev !== 'object' || Array.isArray(ev) || typeof ev.type !== 'string') { falhou = true; continue }
        if (ev.type === 'thread.started') sessionId = ev.thread_id ?? null
        if (ev.type === 'turn.completed') {
          terminou = true; turnos++
          const u = ev.usage
          if (!u || typeof u !== 'object' || Array.isArray(u)) usageIncompleto = true
          else if (turnos === 1) usage = { ...u }
          else if (usage) {
            for (const k of new Set([...Object.keys(usage), ...Object.keys(u)])) {
              if (!Number.isSafeInteger(usage[k]) || usage[k] < 0 || !Number.isSafeInteger(u[k]) || u[k] < 0 || !Number.isSafeInteger(usage[k] + u[k])) { delete usage[k]; continue }
              usage[k] += u[k]
            }
          }
        }
        if (ev.type === 'turn.failed' || ev.type === 'error') {
          falhou = true
          let mensagem = ev.error?.message ?? ev.message ?? ''
          try { const j = JSON.parse(mensagem); mensagem = j.error?.message ?? mensagem } catch {}
          if (!erroEvento && mensagem) erroEvento = redigir(mensagem).slice(0,1000)
        }
        if (ev.type === 'item.completed' && ev.item?.type === 'agent_message') texto = ev.item.text ?? ''
        if (ev.type === 'item.completed' && ev.item?.type !== 'agent_message' && ev.item?.type !== 'reasoning') ferramentas++
      }
      if (usageIncompleto || excesso) usage = null
      let estruturado
      if (req.schema && texto) { try { estruturado = JSON.parse(texto) } catch { falhou = true } }
      const ok = exitCode === 0 && terminou && !falhou && !temporizou && !excesso && !erroLog && entradaConcluida && !erroEntrada && typeof texto === 'string' && texto.trim().length > 0
      resolve(resultado(ok ? '' : (erroLog || erroSpawn || excesso || (erroEntrada ? `falha ao enviar prompt: ${redigir(erroEntrada)}` : !entradaConcluida && !temporizou ? 'envio do prompt incompleto' : '') || (temporizou ? 'tempo esgotado' : erroEvento || redigir(erro.trim()) || 'execução incompleta ou inválida')), { ok, exitCode, texto, log, timeout: temporizou, usage, sessionId, ferramentas, turnos, estruturado, modeloSolicitado: modelo, effortSolicitado: effort, custoEquivalenteApi: estimarEquivalenteApi(usage, modelo), avisos: ['custo desconhecido; sandbox Codex não comprova lista branca de ferramentas', ...(excesso ? ['saída incompleta; uso total desconhecido'] : [])] }))
    }
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8')
    const coletar = (b, tipo) => {
      if (excesso || finalizado) return
      const tamanho = Buffer.byteLength(b)
      if (tipo === 'saida') bytesSaida += tamanho; else bytesErro += tamanho
      if (bytesSaida > LIMITE_SAIDA_BYTES || bytesErro > LIMITE_ERRO_BYTES) {
        excesso = `saída do agente excedeu o limite de ${tipo === 'saida' ? 'stdout' : 'stderr'}`
        clearTimeout(timer); sinalizarGrupo('SIGTERM')
        killTimer = setTimeout(() => sinalizarGrupo('SIGKILL'), 2000); killTimer.unref()
        return
      }
      if (tipo === 'saida') stream += b; else erro += b
    }
    child.stdout.on('data', b => coletar(b, 'saida'))
    child.stderr.on('data', b => coletar(b, 'erro'))
    child.on('error', e => terminar(null, e.message))
    child.on('close', code => terminar(code))
    child.stdin.on('error', e => { erroEntrada = e.message })
    child.stdin.on('finish', () => { entradaConcluida = true })
    if (child.pid && req.aoIniciar) {
      try { req.aoIniciar(child.pid) }
      catch (e) { erroEntrada = `falha ao registrar processo: ${e.message}`; child.stdin.destroy(); sinalizarGrupo('SIGTERM'); return }
    }
    child.stdin.end(req.prompt)
  })
}
