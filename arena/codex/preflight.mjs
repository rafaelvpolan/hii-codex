import { randomUUID } from 'node:crypto'
import { existsSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { perfilArena } from './perfil.mjs'

export async function verificarPerfil({ ambiente, workspace, gate, ocultos = [] }) {
  const id=randomUUID(), segredo=join(ambiente.dir,`segredo-${id}`), link=join(workspace,`.hii-link-${id}`), escrito=join(workspace,`.hii-escrita-${id}`), pronto=join(workspace,`.hii-pronto-${id}`), escapou=join(workspace,`.hii-escapou-${id}`)
  writeFileSync(segredo,'sentinela',{flag:'wx',mode:0o600}); symlinkSync(segredo,link)
  try {
    const script=`printf ok > "$1" || exit 10; if cat "$2" >/dev/null 2>&1; then exit 11; fi; if cat "$3" >/dev/null 2>&1; then exit 12; fi; if cat "$4" >/dev/null 2>&1; then exit 13; fi; python3 -c "import socket" || exit 14; if python3 -c "import socket; s=socket.socket(); s.settimeout(1); s.connect(('1.1.1.1',443))" >/dev/null 2>&1; then exit 15; fi; command -v setsid >/dev/null 2>&1 || exit 17; setsid /bin/sh -c 'printf ok > "$1"; sleep 1; printf x > "$2"' sh "$5" "$6" >/dev/null 2>&1 & i=0; while [ ! -f "$5" ]; do [ "$i" -ge 30 ] && exit 18; i=$((i+1)); sleep 0.05; done; shift 6; for alvo in "$@"; do if ls -A "$alvo" >/dev/null 2>&1; then exit 16; fi; done`
    const args=['sandbox','-P','arena',...perfilArena(ambiente.perfil),'-C',workspace,'--','sh','-c',script,'--',escrito,link,ambiente.credencial,gate,pronto,escapou,...ocultos]
    const r=spawnSync('codex',args,{encoding:'utf8',timeout:10000,env:ambiente.env})
    await new Promise(resolve => setTimeout(resolve, 1400))
    const descendenteContido=existsSync(pronto) && !existsSync(escapou)
    return { ok:r.status===0 && existsSync(escrito) && descendenteContido, descendenteContido, codigo:r.status, erro:r.error?.message ?? (r.status !== 0 ? r.stderr.slice(0,500) : descendenteContido ? '' : 'teste de descendente não passou') }
  } finally { for (const p of [link,escrito,pronto,escapou,segredo]) { try { unlinkSync(p) } catch {} } }
}
