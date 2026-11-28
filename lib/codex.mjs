import { perfilArena } from '../arena/codex/perfil.mjs'
import { realpathSync } from 'node:fs'
import { estimarEquivalenteApi } from './custos.mjs'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Codex usa políticas de sandbox por processo. Não equivale à lista de ferramentas do Claude.
export function despacharCodex(req, { bin = process.env.HII_CODEX_BIN || 'codex', env = process.env } = {}) {
  const inicio = Date.now()
  const resultado = (motivo, extra = {}) => ({ ok: false, exitCode: null, ms: Date.now() - inicio, custoUsd: null,
    turnos: 0, ferramentas: 0, texto: '', log: null, timeout: false, motivo, sessionId: null,
    initFerramentas: null, usage: null, modelUsage: null, negacoes: [], terminalReason: null,
    resultados: [], estruturado: undefined, avisos: [], ...extra })
  if (process.platform === 'win32') return Promise.resolve(resultado('contenção da árvore de processos não suportada neste sistema'))
  if (!['read-only', 'escreve'].includes(req.spec?.escopo)) return Promise.resolve(resultado('escopo de despacho inválido'))
  if (typeof req.tetoUsd === 'number') return Promise.resolve(resultado('Codex não fornece limite verificável em dólares para este despacho'))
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
  const modelo = req.modelo ?? env.HII_CODEX_MODEL ?? null
  if (modelo !== null && (typeof modelo !== 'string' || !modelo.trim())) return Promise.resolve(resultado('modelo inválido'))
  mkdirSync(req.dirLog, { recursive: true })
  const tmp = mkdtempSync(join(tmpdir(), 'hii-codex-'))
  const log = join(req.dirLog, `${String(req.rotulo ?? req.spec.id ?? 'codex').replace(/[^a-zA-Z0-9_.-]/g, '_')}.jsonl`)
  const sandbox = req.spec.escopo === 'read-only' ? 'read-only' : 'workspace-write'
  const args = ['exec', '--json', '--ephemeral', '--ignore-user-config', ...(flagsArena ?? ['--sandbox', sandbox]), '-C', req.cwd ?? req.raiz]
  if (modelo) args.push('--model', modelo)
  if (req.schema) { const arq = join(tmp, 'schema.json'); writeFileSync(arq, JSON.stringify(req.schema)); args.push('--output-schema', arq) }
  args.push('-')
  return new Promise(resolve => {
    let stream = '', erro = '', temporizou = false, finalizado = false
    const child = spawn(bin, args, { cwd: req.cwd ?? req.raiz, detached: true, env, stdio: ['pipe', 'pipe', 'pipe'] })
    // Grupo próprio: encerra também subprocessos que permaneceram no grupo.
    const sinalizarGrupo = sinal => { if (!child.pid) return; try { process.kill(-child.pid, sinal) } catch (e) { if (e.code !== 'ESRCH') throw e } }
    let killTimer
    const timer = setTimeout(() => { temporizou = true; sinalizarGrupo('SIGTERM'); killTimer = setTimeout(() => sinalizarGrupo('SIGKILL'), 2000); killTimer.unref() }, req.timeoutMs ?? 900000)
    const terminar = (exitCode, erroSpawn = '') => {
      if (finalizado) return; finalizado = true; clearTimeout(timer); clearTimeout(killTimer)
      sinalizarGrupo('SIGKILL')
      writeFileSync(log, stream); rmSync(tmp, { recursive: true, force: true })
      let texto = '', usage = null, sessionId = null, ferramentas = 0, turnos = 0, terminou = false, falhou = false
      for (const linha of stream.split('\n')) {
        if (!linha.trim()) continue
        let ev; try { ev = JSON.parse(linha) } catch { falhou = true; continue }
        if (ev.type === 'thread.started') sessionId = ev.thread_id ?? null
        if (ev.type === 'turn.completed') { usage = ev.usage ?? null; terminou = true; turnos++ }
        if (ev.type === 'turn.failed' || ev.type === 'error') falhou = true
        if (ev.type === 'item.completed' && ev.item?.type === 'agent_message') texto = ev.item.text ?? ''
        if (ev.type === 'item.completed' && ev.item?.type !== 'agent_message' && ev.item?.type !== 'reasoning') ferramentas++
      }
      let estruturado
      if (req.schema && texto) { try { estruturado = JSON.parse(texto) } catch { falhou = true } }
      const ok = exitCode === 0 && terminou && !falhou && !temporizou && Boolean(texto)
      resolve(resultado(ok ? '' : (erroSpawn || (temporizou ? 'tempo esgotado' : erro.trim() || 'execução incompleta ou inválida')), { ok, exitCode, texto, log, timeout: temporizou, usage, sessionId, ferramentas, turnos, estruturado, modeloSolicitado: modelo, custoEquivalenteApi: estimarEquivalenteApi(usage, modelo), avisos: ['custo desconhecido; sandbox Codex não comprova lista branca de ferramentas'] }))
    }
    child.stdout.on('data', b => { stream += b.toString() })
    child.stderr.on('data', b => { erro += b.toString() })
    child.on('error', e => terminar(null, e.message))
    child.on('close', code => terminar(code))
    child.stdin.on('error', () => {})
    child.stdin.end(req.prompt)
  })
}
