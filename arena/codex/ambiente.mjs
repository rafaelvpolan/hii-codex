import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { perfilArena } from './perfil.mjs'

// Os arquivos de autenticação ficam fora do workspace e são negados às ferramentas.
export function criarAmbiente({ workspace, variante, repo, authFile, modelo = null, denyPaths = [], runtimeNode = dirname(dirname(process.execPath)) }) {
  if (!['hii-codex','codex-puro'].includes(variante)) throw new Error('variante inválida')
  if (!lstatSync(authFile).isFile()) throw new Error('authFile deve ser um arquivo regular')
  const dir=mkdtempSync(join(tmpdir(),'hii-arena-ambiente-')); chmodSync(dir,0o700)
  try {
    const home=join(dir,'codex-home'); mkdirSync(home,{mode:0o700})
    const credencial=join(home,'auth.json'); copyFileSync(authFile,credencial); chmodSync(credencial,0o600)
    const runtimePaths=[runtimeNode], env={PATH:process.env.PATH ?? '/usr/bin:/bin', HOME:home, CODEX_HOME:home, LANG:'C.UTF-8'}
    if (modelo !== null) env.HII_CODEX_MODEL = modelo
    let hiiHome=null
    if (variante === 'hii-codex') {
      const skills=join(home,'skills'); mkdirSync(skills,{mode:0o700})
      for (const nome of ['hii','hii-plan','hii-review','hii-review-pr']) cpSync(join(repo,'skills',nome),join(skills,nome),{recursive:true})
      hiiHome=join(dir,'hii-runtime'); mkdirSync(hiiHome,{mode:0o700})
      mkdirSync(join(hiiHome,'bin')); mkdirSync(join(hiiHome,'lib'))
      copyFileSync(join(repo,'bin','hii.mjs'),join(hiiHome,'bin','hii.mjs'))
      copyFileSync(join(repo,'lib','modo.mjs'),join(hiiHome,'lib','modo.mjs'))
      cpSync(join(repo,'motor-core'),join(hiiHome,'motor-core'),{recursive:true})
      if (existsSync(join(repo,'nucleo','bin','motor.mjs'))) {
        mkdirSync(join(hiiHome,'nucleo'))
        for (const nome of ['lib','bin','config']) cpSync(join(repo,'nucleo',nome),join(hiiHome,'nucleo',nome),{recursive:true})
        for (const nome of ['codex.mjs','custos.mjs']) copyFileSync(join(repo,'lib',nome),join(hiiHome,'lib',nome))
        mkdirSync(join(hiiHome,'arena','codex'),{recursive:true})
        copyFileSync(join(repo,'arena','codex','perfil.mjs'),join(hiiHome,'arena','codex','perfil.mjs'))
      }
      runtimePaths.push(skills,hiiHome)
    }
    const perfil={workspace:resolve(workspace),runtimePaths,denyPaths:[resolve(repo),credencial,...denyPaths.map(p => resolve(p))],hiiHome,modelo}
    perfilArena(perfil) // valida todos os caminhos antes de retornar
    return { dir, home, credencial, hiiHome, env, perfil, limpar: () => rmSync(dir,{recursive:true,force:true}) }
  } catch (e) { rmSync(dir,{recursive:true,force:true}); throw e }
}
