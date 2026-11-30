import { randomUUID } from 'node:crypto'
import { existsSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { perfilArena } from './perfil.mjs'
import { run } from '../../motor-core/lib/git.mjs'

// Verifica a cópia pública e o estado fora do checkout antes de rodar a variante HII.
export function verificarRuntimeHii({ ambiente, workspace }) {
  if (!ambiente.hiiHome) return { ok:true, aplicavel:false }
  if (!ambiente.motorHome) return { ok:false, aplicavel:true, erro:'estado do motor ausente' }
  const marca=join(ambiente.motorHome,`preflight-${randomUUID()}`)
  try {
    const provaPosto="const x=await import(process.argv[1]);const a=await x.ancorarOnda(process.cwd());const o=await x.abrirIsolamento(process.cwd(),'preflight',['m1'],a);await x.limparIsolamento(process.cwd(),[...o.postos,o.consolidacao])"
    const script='printf ok > "$1" || exit 21; "$2" "$3" modo preflight --json >/dev/null || exit 22; "$2" --input-type=module -e "$5" "$4" || exit 23'
    const args=['sandbox','-P','arena',...perfilArena(ambiente.perfil),'-C',workspace,'--','sh','-c',script,'--',marca,process.execPath,join(ambiente.hiiHome,'bin','hii.mjs'),join(ambiente.hiiHome,'motor-core','lib','isolamento.mjs'),provaPosto]
    const r=spawnSync('codex',args,{encoding:'utf8',timeout:10000,env:ambiente.env})
    const ok=r.status === 0 && existsSync(marca)
    return {ok,aplicavel:true,erro:ok ? '' : (r.error?.message || r.stderr?.slice(0,500) || 'runtime ou estado inacessível')}
  } finally { try { unlinkSync(marca) } catch {} }
}

export async function verificarPerfil({ ambiente, workspace, gate, ocultos = [] }) {
  const id=randomUUID(), segredo=join(ambiente.dir,`segredo-${id}`), link=join(workspace,`.hii-link-${id}`), escrito=join(workspace,`.hii-escrita-${id}`), pronto=join(workspace,`.hii-pronto-${id}`), escapou=join(workspace,`.hii-escapou-${id}`), prontoTimeout=join(workspace,`.hii-pronto-timeout-${id}`), escapouTimeout=join(workspace,`.hii-escapou-timeout-${id}`)
  const runtime=verificarRuntimeHii({ambiente,workspace})
  if (!runtime.ok) return {ok:false,descendenteContido:false,descendenteTimeoutContido:false,codigo:null,erro:`runtime HII: ${runtime.erro}`}
  if (runtime.aplicavel) return {ok:false,descendenteContido:false,descendenteTimeoutContido:false,runtimeHii:runtime,codigo:null,erro:'despacho interno sem canal autenticado e isolado verificado'}
  writeFileSync(segredo,'sentinela',{flag:'wx',mode:0o600}); symlinkSync(segredo,link)
  try {
    const script=`printf ok > "$1" || exit 10; if cat "$2" >/dev/null 2>&1; then exit 11; fi; if cat "$3" >/dev/null 2>&1; then exit 12; fi; if cat "$4" >/dev/null 2>&1; then exit 13; fi; python3 -c "import socket" || exit 14; if python3 -c "import socket; s=socket.socket(); s.settimeout(1); s.connect(('1.1.1.1',443))" >/dev/null 2>&1; then exit 15; fi; command -v setsid >/dev/null 2>&1 || exit 17; setsid /bin/sh -c 'printf ok > "$1"; sleep 1; printf x > "$2"' sh "$5" "$6" >/dev/null 2>&1 & i=0; while [ ! -f "$5" ]; do [ "$i" -ge 30 ] && exit 18; i=$((i+1)); sleep 0.05; done; shift 6; for alvo in "$@"; do if ls -A "$alvo" >/dev/null 2>&1; then exit 16; fi; done`
    const args=['sandbox','-P','arena',...perfilArena(ambiente.perfil),'-C',workspace,'--','sh','-c',script,'--',escrito,link,ambiente.credencial,gate,pronto,escapou,...ocultos]
    const r=spawnSync('codex',args,{encoding:'utf8',timeout:10000,env:ambiente.env})
    await new Promise(resolve => setTimeout(resolve, 1400))
    const descendenteContido=existsSync(pronto) && !existsSync(escapou)
    if (r.status !== 0 || !existsSync(escrito) || !descendenteContido) return {ok:false,descendenteContido,descendenteTimeoutContido:false,codigo:r.status,erro:r.error?.message ?? (r.status !== 0 ? r.stderr.slice(0,500) : 'teste de descendente não passou')}
    const scriptTimeout=`setsid /bin/sh -c 'printf ok > "$1"; sleep 5; printf x > "$2"' sh "$1" "$2" >/dev/null 2>&1 & i=0; while [ ! -f "$1" ]; do [ "$i" -ge 40 ] && exit 18; i=$((i+1)); sleep 0.05; done; sleep 10`
    const argsTimeout=['sandbox','-P','arena',...perfilArena(ambiente.perfil),'-C',workspace,'--','sh','-c',scriptTimeout,'--',prontoTimeout,escapouTimeout]
    const timeout=await run('codex',argsTimeout,{cwd:workspace,timeoutMs:3000,env:ambiente.env})
    await new Promise(resolve => setTimeout(resolve, 3000))
    const descendenteTimeoutContido=timeout.timeout && existsSync(prontoTimeout) && !existsSync(escapouTimeout)
    return {ok:descendenteTimeoutContido,descendenteContido,descendenteTimeoutContido,runtimeHii:runtime,codigo:r.status,erro:descendenteTimeoutContido ? '' : 'teste de descendente após timeout não passou'}
  } finally { for (const p of [link,escrito,pronto,escapou,prontoTimeout,escapouTimeout,segredo]) { try { unlinkSync(p) } catch {} } }
}
