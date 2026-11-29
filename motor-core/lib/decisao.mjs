import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { despacharCodex } from '../../lib/codex.mjs'

export const MODOS_DA_DECISAO = Object.freeze(['desligado', 'sombra', 'aplicar'])
export const PERGUNTAS_DE_RISCO = Object.freeze({
  concorrencia: 'A tarefa pode afetar concorrência, filas, tentativas ou operações simultâneas?',
  dinheiro: 'A tarefa pode afetar cálculos ou armazenamento de valores financeiros?',
  isolamento: 'A tarefa pode afetar isolamento entre usuários ou organizações?',
  acesso: 'A tarefa pode afetar autenticação, autorização ou permissões?',
  dados: 'A tarefa pode afetar esquema, migração, exclusão ou alteração de dados persistidos?',
  cache: 'A tarefa pode afetar cache compartilhado entre usuários?',
})
export function modoDaDecisao(env = process.env) {
  const modo = String(env.MOTOR_DECISAO ?? '').trim().toLowerCase() || 'desligado'
  if (!MODOS_DA_DECISAO.includes(modo)) throw new Error('MOTOR_DECISAO inválido')
  return modo
}
export function estadoDaMicrotask(m, plano) {
  const cortar = (texto, n) => String(texto ?? '').slice(0, n)
  return JSON.stringify({ objetivo:cortar(plano?.objetivo,600), tarefa:{ titulo:cortar(m?.titulo,300), instrucao:cortar(m?.instrucao,2000), arquivos:(m?.arquivos ?? []).slice(0,40).map(a => cortar(a,500)) } })
}
export function schemaDaDecisao() {
  const ids = Object.keys(PERGUNTAS_DE_RISCO)
  return { type:'object', additionalProperties:false, properties:Object.fromEntries(ids.map(id=>[id,{type:'boolean'}])), required:ids }
}
export async function perguntarAoCodex(p, o = {}) {
  const inicio=Date.now()
  if (!p.raiz || !p.dirLog) return {ok:false,motivo:'raiz e diretório de log são necessários',ms:Date.now()-inicio}
  try {
    const despachar=o.despachar ?? despacharCodex
    const r=await despachar({raiz:p.raiz,dirLog:p.dirLog,rotulo:'decisao-risco',spec:{id:'decisao-risco',escopo:'read-only',perfil:{effort:'low'}},schema:schemaDaDecisao(),timeoutMs:o.timeoutMs ?? 120000,prompt:`Avalie a tarefa abaixo para identificar riscos que justifiquem revisão adicional. Responda apenas JSON com os campos booleanos solicitados; na dúvida marque true.\n${Object.entries(PERGUNTAS_DE_RISCO).map(([id,q])=>`${id}: ${q}`).join('\n')}\nTarefa: ${p.estado}`})
    const respostas=r?.estruturado, ids=Object.keys(PERGUNTAS_DE_RISCO)
    const medicao={usage:r?.usage ?? null,custoEquivalenteApi:r?.custoEquivalenteApi ?? null,log:r?.log ?? null,modeloSolicitado:r?.modeloSolicitado ?? null,sessionId:r?.sessionId ?? null,turnos:r?.turnos ?? null,ferramentas:r?.ferramentas ?? null,timeout:r?.timeout ?? null}
    if (!r?.ok) return {ok:false,motivo:r?.motivo || 'despacho não concluiu',ms:Date.now()-inicio,...medicao}
    if (!respostas || Array.isArray(respostas) || typeof respostas !== 'object' || Object.keys(respostas).length !== ids.length || ids.some(id=>typeof respostas[id] !== 'boolean')) return {ok:false,motivo:'resposta estruturada inválida',ms:Date.now()-inicio,...medicao}
    return {ok:true,respostas,ms:Date.now()-inicio,...medicao}
  } catch(e) { return {ok:false,motivo:String(e?.message ?? e).slice(0,200),ms:Date.now()-inicio} }
}
export async function segundaOpiniaoDaLente(p, o = {}) {
  const modo=modoDaDecisao(o.env ?? process.env)
  if (modo==='desligado') return {modo,acrescentar:false,motivos:[],registro:null}
  const r=await perguntarAoCodex({raiz:p.raiz,dirLog:p.dir ? join(p.dir,'agentes') : null,estado:estadoDaMicrotask(p.m,p.plano)},o)
  const riscos=r.ok ? Object.entries(r.respostas).filter(([,ativo])=>ativo).map(([id])=>id) : []
  const acrescentar=modo==='aplicar' && (!r.ok || riscos.length>0)
  const motivos=r.ok ? riscos.map(id=>`Codex: ${id}`) : ['segunda opinião indisponível: revisão preventiva']
  const {ok,respostas,motivo,...medicao}=r
  const registro={id:randomUUID(),quando:new Date().toISOString(),ponto:'lente-da-microtask',microtask:p.m?.id ?? null,modo,regra:'sem gatilho',codex:ok ? {respostas,...medicao} : {erro:motivo,...medicao},teriaAcrescentado:!r.ok || riscos.length>0,acrescentou:acrescentar}
  return {modo,acrescentar,motivos:acrescentar || r.ok ? motivos : [],registro}
}
export function registrarDecisao(dir, registro) {
  if (registro) appendFileSync(join(dir,'decisoes.jsonl'),`${JSON.stringify(registro)}\n`,{mode:0o600})
}

// Registra cada chamada uma vez; custo faturado permanece desconhecido.
export function registrarMedicaoDaDecisao(estado, registro) {
  if (!estado || !registro?.id || !registro.codex) throw new Error('registro de decisão inválido')
  estado.agentes ??= []
  if (estado.agentes.some(a => a.decisaoId === registro.id)) return false
  const c=registro.codex
  estado.agentes.push({decisaoId:registro.id,microtask:`decisao:${registro.microtask ?? 'desconhecida'}`,especialista:'decisao-risco',modelo:c.modeloSolicitado ?? 'desconhecido',modeloSolicitado:c.modeloSolicitado ?? null,effort:'low',escopo:'read-only',ok:!c.erro,ms:c.ms ?? 0,custoUsd:null,custoEquivalenteApi:c.custoEquivalenteApi ?? null,usage:c.usage ?? null,sessionId:c.sessionId ?? null,log:c.log ?? '',turnos:c.turnos ?? null,ferramentas:c.ferramentas ?? null,timeout:c.timeout ?? null,modelUsage:null,negacoes:[],avisos:[],hooks:[],terminalReason:null,subagentes:null,rateLimit:null,resultados:[],instante:registro.quando ?? new Date().toISOString()})
  return true
}
