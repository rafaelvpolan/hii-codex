import { realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, sep } from 'node:path'

const dentro = (raiz, alvo) => { const r=relative(raiz, alvo); return r === '' || (!r.startsWith(`..${sep}`) && r !== '..' && !isAbsolute(r)) }

// Retorna flags TOML para a CLI. A política limita ferramentas; não valida
// automaticamente MCPs, browser ou outras superfícies do processo hospedeiro.
export function perfilArena({ workspace, runtimePaths = [], denyPaths = [], hiiHome = null, motorHome = null, modelo = null }) {
  const w=realpathSync(workspace), runtime=runtimePaths.map(p => realpathSync(p)), negados=denyPaths.map(p => realpathSync(p))
  if (negados.some(d => dentro(w,d) || dentro(d,w))) throw new Error('workspace e caminhos negados se sobrepõem')
  if (runtime.some(r => dentro(r,w) || dentro(w,r) || negados.some(d => dentro(r,d)))) throw new Error('runtime sobrepõe workspace ou caminho negado')
  const hii = hiiHome ? realpathSync(hiiHome) : null
  if (hii && !runtime.some(r => dentro(r,hii))) throw new Error('HII_HOME deve estar em um caminho de runtime permitido')
  const estado = motorHome ? realpathSync(motorHome) : null
  if (estado && (!hii || dentro(w,estado) || dentro(estado,w) || runtime.some(r => dentro(r,estado) || dentro(estado,r)) || negados.some(d => dentro(d,estado) || dentro(estado,d)))) throw new Error('estado do motor sobrepõe outro caminho ou não possui runtime HII')
  const itens = [ '":minimal"="read"', ...runtime.map(r => `${JSON.stringify(r)}="read"`), `${JSON.stringify(w)}="write"`, ...(estado ? [`${JSON.stringify(estado)}="write"`] : []), ...negados.map(d => `${JSON.stringify(d)}="deny"`) ]
  if (modelo !== null && (typeof modelo !== 'string' || !/^[a-zA-Z0-9._-]{1,128}$/.test(modelo))) throw new Error('modelo inválido')
  const vars = hii ? ['-c', `shell_environment_policy.set.HII_CODEX_HOME=${JSON.stringify(hii)}`, ...(estado ? ['-c', `shell_environment_policy.set.MOTOR_HOME=${JSON.stringify(estado)}`] : []), ...(modelo ? ['-c', `shell_environment_policy.set.HII_CODEX_MODEL=${JSON.stringify(modelo)}`] : [])] : []
  return ['-c','default_permissions="arena"','-c',`permissions.arena.filesystem={ ${itens.join(', ')} }`,
    '-c','permissions.arena.network.enabled=false','-c','web_search="disabled"',
    '-c','mcp_servers={}','-c','shell_environment_policy.inherit="none"',
    '-c',`shell_environment_policy.set.PATH=${JSON.stringify(dirname(process.execPath) + ':/usr/bin:/bin')}`, ...vars,
    '--disable','apps','--disable','browser_use','--disable','computer_use']
}
