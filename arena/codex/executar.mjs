import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { criarAmbiente } from './ambiente.mjs'
import { verificarPerfil } from './preflight.mjs'
import { despacharCodex } from '../../lib/codex.mjs'
import { fingerprint } from './fingerprint.mjs'

const raizPadrao=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const hash = b => createHash('sha256').update(b).digest('hex')
const git = (dir, ...args) => execFileSync('git',args,{cwd:dir,encoding:'utf8'}).trim()

export async function executar({rodada,variante,modelo,repo=raizPadrao,authFile=join(homedir(),'.codex','auth.json'),bin,verificador=verificarPerfil,versaoCodex=() => execFileSync('codex',['--version'],{encoding:'utf8'}).trim(),timeoutMs=900000}) {
  if (!rodada || !['hii-codex','codex-puro'].includes(variante) || typeof modelo !== 'string' || !modelo.trim()) throw new Error('rodada, variante e modelo explícito são obrigatórios')
  const capacidades=JSON.parse(readFileSync(join(repo,'motor-core','capacidades.json'),'utf8'))
  if (capacidades.cicloCompleto !== true) throw new Error('motor completo ainda não está disponível; não iniciar comparação')
  const dir=resolve(rodada), workspace=join(dir,variante), manifesto=JSON.parse(readFileSync(join(dir,'manifesto.json'),'utf8'))
  if (!['simples','media','complexa'].includes(manifesto.caso)) throw new Error('caso inválido')
  const pedido=readFileSync(join(dir,'pedido.md'),'utf8')
  if (hash(pedido) !== manifesto.pedidoHash || git(workspace,'rev-parse','HEAD') !== manifesto.base || git(workspace,'status','--porcelain=v1','--untracked-files=all')) throw new Error('base, pedido ou árvore de trabalho divergente')
  const execucoes=join(dir,'execucoes'); mkdirSync(execucoes,{recursive:true}); const saida=join(execucoes,variante); mkdirSync(saida)
  const rival=variante==='hii-codex' ? 'codex-puro' : 'hii-codex'
  const ocultos=[join(dir,'base'),join(dir,rival),execucoes]
  const ambiente=criarAmbiente({workspace,variante,repo,authFile,modelo,denyPaths:ocultos})
  try {
    const gate=join(repo,'arena','codex','casos',manifesto.caso,'gate.test.mjs')
    if (!existsSync(gate)) throw new Error('gate ausente')
    const prova=await verificador({ambiente,workspace,gate,ocultos})
    if (!prova.ok) throw new Error(`perfil de isolamento falhou: ${prova.erro || prova.codigo}`)
    const versao=versaoCodex()
    const configHash=hash(JSON.stringify({modelo,versao,perfil:hash(readFileSync(join(repo,'arena','codex','perfil.mjs')))}))
    const prompt=(variante==='hii-codex'?'Use a skill $hii para executar o pedido.\n\n':'')+pedido+'\nNão faça commit, push, merge ou PR. Pare ao concluir a implementação.'
    const r=await despacharCodex({raiz:workspace,dirLog:saida,spec:{id:'execucao',escopo:'escreve'},modelo,perfilArena:ambiente.perfil,prompt,timeoutMs},{...(bin?{bin}:{}),env:ambiente.env})
    const arvoreFinal=fingerprint(workspace)
    let integridadeGit=false
    try {
      const gitdir=lstatSync(join(workspace,'.git'))
      const postos=git(workspace,'worktree','list','--porcelain','-z').split('\0').filter(x=>x.startsWith('worktree '))
      integridadeGit=gitdir.isDirectory() && !gitdir.isSymbolicLink() && git(workspace,'rev-parse','HEAD')===manifesto.base &&
        git(workspace,'symbolic-ref','--quiet','--short','HEAD')==='main' && !git(workspace,'remote') && postos.length===1
    } catch { /* Estado Git não verificável invalida a execução. */ }
    const registro={arvoreFinal,integridadeGit,caso:manifesto.caso,base:manifesto.base,pedidoHash:manifesto.pedidoHash,modelo,configHash,competidor:variante,isolamento:'parcial',preflight:prova,ok:r.ok && integridadeGit,motivo:integridadeGit ? r.motivo : 'metadados Git ou worktrees divergentes após execução',tempoMs:r.ms,uso:r.usage,custoUsd:null,custoEquivalenteApi:r.custoEquivalenteApi ?? null,log:basename(r.log ?? ''),resumo:r.texto}
    writeFileSync(join(saida,'execucao.json'),JSON.stringify(registro,null,2)+'\n',{flag:'wx',mode:0o600})
    return registro
  } finally { ambiente.limpar() }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try { const [rodada,variante,modelo]=process.argv.slice(2); const r=await executar({rodada,variante,modelo}); console.log(JSON.stringify(r,null,2)); if(!r.ok) process.exitCode=1 }
  catch(e) { console.error(e.message); process.exitCode=2 }
}
