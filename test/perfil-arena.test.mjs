import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { perfilArena } from '../arena/codex/perfil.mjs'

test('perfil recusa sobreposição entre área permitida e negada', () => {
 const d=mkdtempSync(join(tmpdir(),'perfil-')), w=join(d,'w'); mkdirSync(w)
 assert.throws(() => perfilArena({workspace:w,denyPaths:[d]}),/sobrepõem/)
})

test('sandbox Codex permite escrita e nega leitura externa, link e rede', t => {
 if (process.platform !== 'linux' || spawnSync('codex',['--version']).status !== 0) { t.skip('Codex CLI Linux indisponível'); return }
 const d=mkdtempSync(join(tmpdir(),'perfil-codex-')), w=join(d,'w'), segredo=join(d,'segredo'); mkdirSync(w); writeFileSync(segredo,'privado'); symlinkSync(segredo,join(w,'link'))
 const flags=perfilArena({workspace:w,runtimePaths:[dirname(dirname(process.execPath))],denyPaths:[segredo]})
 const script=`touch "$1" || exit 10; if cat "$2" >/dev/null 2>&1; then exit 11; fi; if cat "$3" >/dev/null 2>&1; then exit 12; fi; python3 -c "import socket" || exit 13; if python3 -c "import socket; s=socket.socket(); s.settimeout(1); s.connect(('1.1.1.1',443))" >/dev/null 2>&1; then exit 9; fi`
 const r=spawnSync('codex',['sandbox','-P','arena',...flags,'-C',w,'--','sh','-c',script,'--',join(w,'ok'),segredo,join(w,'link')],{encoding:'utf8',timeout:10000})
 assert.equal(r.status,0,r.stderr || r.error?.message); assert.equal(existsSync(join(w,'ok')),true)
})
