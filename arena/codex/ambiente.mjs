import { chmodSync, copyFileSync, cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { perfilArena } from './perfil.mjs'

// Não copie links que exponham arquivos fora da árvore de dependências.
function conferirDependencias(repo) {
  const raiz = join(repo,'node_modules'), info = lstatSync(raiz);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('dependências devem ser diretório local; execute npm ci')
  const real = realpathSync(raiz), dentro = p => { const r=relative(real,p); return r === '' || (r !== '..' && !r.startsWith(`..${sep}`) && !isAbsolute(r)) }
  const visitar = dir => { for (const e of readdirSync(dir,{withFileTypes:true})) {
    const caminho=join(dir,e.name)
    if (e.isSymbolicLink()) { if (!dentro(realpathSync(caminho))) throw new Error('dependência aponta para fora de node_modules') }
    else if (e.isDirectory()) visitar(caminho)
    else if (!e.isFile()) throw new Error('tipo de dependência não suportado')
  } }
  visitar(raiz)
  return raiz
}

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
    let hiiHome=null, motorHome=null
    if (variante === 'hii-codex') {
      const skills=join(home,'skills'); mkdirSync(skills,{mode:0o700})
      const nomesSkills=['hii','hii-plan','hii-review','hii-review-pr','hii-refinar']
      for (const nome of nomesSkills) cpSync(join(repo,'skills',nome),join(skills,nome),{recursive:true})
      hiiHome=join(dir,'hii-runtime'); mkdirSync(hiiHome,{mode:0o700})
      for (const nome of ['bin','lib','motor-core']) cpSync(join(repo,nome),join(hiiHome,nome),{recursive:true})
      mkdirSync(join(hiiHome,'skills'))
      for (const nome of nomesSkills) cpSync(join(repo,'skills',nome),join(hiiHome,'skills',nome),{recursive:true})
      mkdirSync(join(hiiHome,'arena','codex'),{recursive:true})
      copyFileSync(join(repo,'arena','codex','perfil.mjs'),join(hiiHome,'arena','codex','perfil.mjs'))
      for (const nome of ['package.json','package-lock.json']) copyFileSync(join(repo,nome),join(hiiHome,nome))
      cpSync(conferirDependencias(repo),join(hiiHome,'node_modules'),{recursive:true,dereference:true})
      motorHome=join(dir,'motor-state'); mkdirSync(motorHome,{mode:0o700}); const temporarios=join(motorHome,'tmp'); mkdirSync(temporarios,{mode:0o700}); Object.assign(env,{MOTOR_HOME:motorHome,TMPDIR:temporarios,TMP:temporarios,TEMP:temporarios})
      runtimePaths.push(skills,hiiHome)
    }
    const perfil={workspace:resolve(workspace),runtimePaths,denyPaths:[resolve(repo),credencial,...denyPaths.map(p => resolve(p))],hiiHome,motorHome,modelo}
    perfilArena(perfil) // valida todos os caminhos antes de retornar
    return { dir, home, credencial, hiiHome, motorHome, env, perfil, limpar: () => rmSync(dir,{recursive:true,force:true}) }
  } catch (e) { rmSync(dir,{recursive:true,force:true}); throw e }
}
