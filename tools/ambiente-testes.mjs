import { join } from 'node:path'

// Não é sandbox de rede ou do sistema de arquivos: apenas separa o ambiente.
export function ambienteDaSuite(dir, origem = process.env, plataforma = process.platform) {
  // Lista explícita: negar apenas nomes comuns de segredo deixa passar agentes
  // SSH, credenciais de nuvem e opções de carregamento ou interpretação.
  const permitidas = new Set(['PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'SYSTEMDRIVE', 'COMSPEC', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ', 'TERM'])
  const env = Object.fromEntries(Object.entries(origem).filter(([k]) => permitidas.has(k.toUpperCase())))
  return Object.assign(env, {
    HOME: join(dir, 'home'), USERPROFILE: join(dir, 'home'),
    MOTOR_HOME: join(dir, 'motor'), CODEX_HOME: join(dir, 'codex'),
    XDG_CONFIG_HOME: join(dir, 'home', '.config'), XDG_CACHE_HOME: join(dir, 'home', '.cache'),
    XDG_STATE_HOME: join(dir, 'home', '.local', 'state'),
    TMPDIR: join(dir, 'tmp'), TMP: join(dir, 'tmp'), TEMP: join(dir, 'tmp'),
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: plataforma === 'win32' ? 'NUL' : '/dev/null',
  })
}
