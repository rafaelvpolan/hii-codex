// Registra mudanças da régua para que o certificado não esconda dispensas
// usadas em etapas anteriores. Integração ao ciclo ainda é necessária.
export const VALVULAS = Object.freeze([
  'MOTOR_TOOLS_FORA_OK', 'MOTOR_LENTE_MUDA_OK', 'MOTOR_SEM_CADEIA',
  'MOTOR_SABOTAGEM_OK', 'MOTOR_SEM_PRECHECAGEM', 'MOTOR_VEREDITO_MANUAL',
  'MOTOR_PERMITIR_BASE', 'MOTOR_BANCO_SEMPRE', 'MOTOR_LACO_FORCADO',
  'MOTOR_GATE_DIFF_LIMIT', 'MOTOR_GATE_LOTES_MAX', 'MOTOR_SEM_VERMELHO',
  'MOTOR_MAX_LENTES', 'MOTOR_CRITERIOS_FILE', 'MOTOR_CONTRATO_FILE',
  'MOTOR_CADEIA_FILE', 'MOTOR_PERFIS_FILE', 'MOTOR_AVAL_SEM_TRANSCRIPT',
  'MOTOR_SEM_LENTE_MICROTASK', 'MOTOR_ACHADO_ABERTO_OK',
  'MOTOR_DESENHAR_SEGUE', 'MOTOR_SO_EXECUCAO', 'MOTOR_PARALELO_ESCRITA',
])

// Nomes não reconhecidos são tratados como válvulas: não há presunção de segurança.
export const AMBIENTE = Object.freeze([
  'MOTOR_HOME', 'MOTOR_ELENCO_FILE', 'MOTOR_AGENTE_TIMEOUT_MS',
  'MOTOR_AGENTE_TETO_USD', 'MOTOR_LACO_TETO_USD', 'MOTOR_LACO_VOLTAS',
  'MOTOR_LACO_VOLTAS_MAX', 'MOTOR_REAJUSTE_RETRIES', 'MOTOR_EVIDENCIA_PARALELA',
  'MOTOR_PRECOS_FILE', 'MOTOR_TIMEOUT_FATOR', 'MOTOR_REPARO_VOLTAS',
  'MOTOR_APRENDIZADOS_DIAS', 'MOTOR_APRENDIZADOS_MAX', 'MOTOR_APRENDIZADOS_CHARS',
  'MOTOR_APRENDIZADOS_NAMESPACE', 'MOTOR_REQUISITOS_OBRIGATORIOS',
  'MOTOR_GARANTIAS_OBRIGATORIAS', 'MOTOR_REVISAO_COMPLETA', 'MOTOR_DESENHAR_MAX',
  'CODEX_BIN', 'CODEX_MODEL',
])
const valorSeguro = (nome, valor) => /TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY/i.test(nome) ? '[REDACTED]' : String(valor)
const aberta = v => v !== undefined && v !== null && String(v) !== '' && String(v) !== '0'
export function separarAmbiente(env = process.env) {
  const valvulas = {}
  const ambiente = {}
  for (const [k, v] of Object.entries(env)) {
    if (!(k.startsWith('MOTOR_') || k === 'CODEX_BIN' || k === 'CODEX_MODEL') || v === undefined) continue
    if (AMBIENTE.includes(k) || !aberta(v)) ambiente[k] = valorSeguro(k, v)
    else valvulas[k] = valorSeguro(k, v)
  }
  return { valvulas, ambiente }
}
export function registrarValvulas(estado, contexto, env = process.env) {
  const { valvulas } = separarAmbiente(env)
  const novas = []
  for (const [valvula, valor] of Object.entries(valvulas)) {
    estado.valvulasUsadas ??= []
    const microtask = contexto.microtask ?? ''
    if (estado.valvulasUsadas.some(v => v.valvula === valvula && v.valor === valor && v.comando === contexto.comando && (v.microtask ?? '') === microtask)) continue
    const registro = { valvula, valor, comando: contexto.comando, ...(microtask ? { microtask } : {}), instante: new Date().toISOString() }
    estado.valvulasUsadas.push(registro)
    novas.push(registro)
  }
  return novas
}
// O adaptador de aval humano ainda não oferece uma fonte de transcript verificável.
export const VARIAVEIS_DO_AVAL = Object.freeze([])
export function variaveisDoAval(env = process.env) {
  return Object.fromEntries(VARIAVEIS_DO_AVAL.filter(k => String(env[k] ?? '').trim() !== '').map(k => [k, String(env[k])]))
}
export function registrarVariaveisDoAval(estado, comando, variaveis) {
  const novas = []
  for (const [valvula, original] of Object.entries(variaveis ?? {})) {
    const valor = valorSeguro(valvula, original)
    estado.valvulasUsadas ??= []
    if (estado.valvulasUsadas.some(v => v.valvula === valvula && v.valor === valor && v.comando === comando)) continue
    const registro = { valvula, valor, comando, instante: new Date().toISOString(), doAval: true }
    estado.valvulasUsadas.push(registro)
    novas.push(registro)
  }
  return novas
}
export function valvulasDoCertificado(estado, env = process.env) {
  const { valvulas, ambiente } = separarAmbiente(env)
  const juntas = { ...valvulas }
  for (const v of [...(estado?.valvulasUsadas ?? [])].reverse()) if (!(v.valvula in juntas)) juntas[v.valvula] = v.valor
  return { valvulas: juntas, ambiente, usadas: [...(estado?.valvulasUsadas ?? [])] }
}
