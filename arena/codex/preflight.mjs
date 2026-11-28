import { randomUUID } from 'node:crypto'
import { existsSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { perfilArena } from './perfil.mjs'

export function verificarPerfil({ ambiente, workspace, gate, ocultos = [] }) {
  const id=randomUUID(), segredo=join(ambiente.dir,`segredo-${id}`), link=join(workspace,`.hii-link-${id}`), escrito=join(workspace,`.hii-escrita-${id}`)
  writeFileSync(segredo,'sentinela',{flag:'wx',mode:0o600}); symlinkSync(segredo,link)
  try {
    const script=`printf ok > "$1" || exit 10; if cat "$2" >/dev/null 2>&1; then exit 11; fi; if cat "$3" >/dev/null 2>&1; then exit 12; fi; if cat "$4" >/dev/null 2>&1; then exit 13; fi; python3 -c "import socket" || exit 14; if python3 -c "import socket; s=socket.socket(); s.settimeout(1); s.connect(('1.1.1.1',443))" >/dev/null 2>&1; then exit 15; fi; shift 4; for alvo in "$@"; do if ls -A "$alvo" >/dev/null 2>&1; then exit 16; fi; done`
    const args=['sandbox','-P','arena',...perfilArena(ambiente.perfil),'-C',workspace,'--','sh','-c',script,'--',escrito,link,ambiente.credencial,gate,...ocultos]
    const r=spawnSync('codex',args,{encoding:'utf8',timeout:10000,env:ambiente.env})
    return { ok:r.status===0 && existsSync(escrito), codigo:r.status, erro:r.error?.message ?? (r.status !== 0 ? r.stderr.slice(0,500) : '') }
  } finally { for (const p of [link,escrito,segredo]) { try { unlinkSync(p) } catch {} } }
}
