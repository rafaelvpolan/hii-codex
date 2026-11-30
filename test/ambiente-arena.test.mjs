import { run } from '../motor-core/lib/git.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { criarAmbiente } from '../arena/codex/ambiente.mjs'
import { perfilArena } from '../arena/codex/perfil.mjs'
import { verificarPerfil, verificarRuntimeHii } from '../arena/codex/preflight.mjs'

test('variantes têm homes separados e somente HII recebe skills', () => {
 const d=mkdtempSync(join(tmpdir(),'ambiente-')), w=join(d,'w'), auth=join(d,'auth'); mkdirSync(w); writeFileSync(auth,'fake')
 const args={workspace:w,repo:resolve('.'),authFile:auth}
 const a=criarAmbiente({...args,variante:'hii-codex'}),b=criarAmbiente({...args,variante:'codex-puro'})
 try {
  assert.notEqual(a.home,b.home); assert.equal(existsSync(join(a.home,'skills','hii','SKILL.md')),true); assert.equal(existsSync(join(b.home,'skills')),false); assert.ok(a.hiiHome); assert.equal(b.hiiHome,null)
  assert.equal(a.env.CODEX_HOME,a.home); assert.equal(b.env.CODEX_HOME,b.home); assert.equal(a.env.GH_TOKEN,undefined); assert.equal(a.env.OPENAI_API_KEY,undefined)
  assert.equal(existsSync(join(a.hiiHome,'nucleo')),false); assert.equal(existsSync(join(a.home,'skills','hii-refinar','SKILL.md')),true)
  const cli=spawnSync(process.execPath,[join(a.hiiHome,'bin','hii.mjs'),'modo','corrigir saída','--json'],{cwd:w,env:a.env,encoding:'utf8'})
  assert.equal(cli.status,0,cli.stderr); assert.ok(JSON.parse(cli.stdout))
  assert.equal(a.env.MOTOR_HOME,a.motorHome); assert.equal(b.env.MOTOR_HOME,undefined)
  assert.ok(perfilArena(a.perfil).some(x=>x.includes('shell_environment_policy.set.MOTOR_HOME')))
  const git=(...args)=>{const r=spawnSync('git',args,{cwd:w,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()}
  git('init','-q');writeFileSync(join(w,'base.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=t@example.invalid','commit','-qm','base')
  const abrir=spawnSync(process.execPath,[join(a.hiiHome,'bin','hii.mjs'),'abrir','ajustar','--sobre','HEAD'],{cwd:w,env:a.env,encoding:'utf8'})
  assert.equal(abrir.status,0,abrir.stderr); assert.ok(readdirSync(a.motorHome).length>0)
 } finally { a.limpar(); b.limpar() }
 assert.equal(existsSync(a.dir),false); assert.equal(existsSync(b.dir),false)
})

test('perfil deixa ler skill e nega credencial separada', async t => {
 if (process.platform !== 'linux' || spawnSync('codex',['--version']).status !== 0) { t.skip('Codex CLI Linux indisponível'); return }
 const d=mkdtempSync(join(tmpdir(),'ambiente-')), w=join(d,'w'), auth=join(d,'auth'); mkdirSync(w); writeFileSync(auth,'fake')
 const a=criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'hii-codex'})
 try {
  const flags=perfilArena(a.perfil), skill=join(a.home,'skills','hii','SKILL.md')
  const script='cat "$1" >/dev/null || exit 10; if cat "$2" >/dev/null 2>&1; then exit 11; fi; printf ok > "$3/prova" || exit 12; if printf ruim > "$4/alterado" 2>/dev/null; then exit 13; fi'
  const r=spawnSync('codex',['sandbox','-P','arena',...flags,'-C',w,'--','sh','-c',script,'--',skill,a.credencial,a.motorHome,a.hiiHome],{encoding:'utf8',timeout:10000,env:a.env})
  assert.equal(r.status,0,r.stderr || r.error?.message)
  const git=(...args)=>{const x=spawnSync('git',args,{cwd:w,encoding:'utf8'});assert.equal(x.status,0,x.stderr)}
  git('init','-q');writeFileSync(join(w,'base.txt'),'base\n');git('add','.');git('-c','user.name=Teste','-c','user.email=t@example.invalid','commit','-qm','base')
  const antes=git('status','--porcelain')
  assert.equal(verificarRuntimeHii({ambiente:a,workspace:w}).ok,true)
  const semCanal=await verificarPerfil({ambiente:a,workspace:w,gate:resolve('arena/codex/casos/simples/gate.test.mjs')})
  assert.equal(semCanal.ok,false);assert.match(semCanal.erro,/despacho interno sem canal/)
  const bloqueado={...a,perfil:{...a.perfil,motorHome:null}}
  assert.equal(verificarRuntimeHii({ambiente:bloqueado,workspace:w}).ok,false)
  const falha=await verificarPerfil({ambiente:bloqueado,workspace:w,gate:resolve('arena/codex/casos/simples/gate.test.mjs')})
  assert.equal(falha.ok,false);assert.match(falha.erro,/runtime HII/);assert.equal(git('status','--porcelain'),antes)
  const abrir=spawnSync('codex',['sandbox','-P','arena',...flags,'-C',w,'--',process.execPath,join(a.hiiHome,'bin','hii.mjs'),'abrir','ajustar','--sobre','HEAD'],{encoding:'utf8',timeout:10000,env:a.env})
  assert.equal(abrir.status,0,abrir.stderr || abrir.error?.message)
  assert.ok(readdirSync(a.motorHome).length>1)
  const trecho="const x=await import(process.argv[1]);const a=await x.ancorarOnda(process.cwd());const o=await x.abrirIsolamento(process.cwd(),'prova',['m1'],a);await x.limparIsolamento(process.cwd(),[...o.postos,o.consolidacao]);console.log('ok')"
  const posto=spawnSync('codex',['sandbox','-P','arena',...perfilArena(a.perfil),'-C',w,'--',process.execPath,'--input-type=module','-e',trecho,join(a.hiiHome,'motor-core','lib','isolamento.mjs')],{encoding:'utf8',timeout:10000,env:a.env})
  assert.equal(posto.status,0,posto.stderr || posto.error?.message)
 } finally { a.limpar() }
})

test('preflight valida o perfil e não deixa arquivos no workspace', async t => {
 if (process.platform !== 'linux' || spawnSync('codex',['--version']).status !== 0) { t.skip('Codex CLI Linux indisponível'); return }
 const d=mkdtempSync(join(tmpdir(),'preflight-')), w=join(d,'w'), auth=join(d,'auth'), rival=join(d,'rival'); mkdirSync(w); mkdirSync(rival); writeFileSync(auth,'fake'); writeFileSync(join(rival,'solucao'),'privado')
 const a=criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'codex-puro',denyPaths:[rival]})
 try { const r=await verificarPerfil({ambiente:a,workspace:w,gate:resolve('arena/codex/casos/simples/gate.test.mjs'),ocultos:[rival]}); assert.equal(r.codigo,0,r.erro); assert.equal(r.descendenteContido,true); assert.equal(r.ok,r.descendenteTimeoutContido); assert.deepEqual(readdirSync(w),[]) } finally { a.limpar() }
})


test('propaga modelo ao runtime HII e rejeita configuração inválida', () => {
 const d=mkdtempSync(join(tmpdir(),'arena-modelo-')), w=join(d,'w'), auth=join(d,'auth'); mkdirSync(w); writeFileSync(auth,'fake')
 const a=criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'hii-codex',modelo:'gpt-6.1-sol'})
 try { assert.equal(a.env.HII_CODEX_MODEL,'gpt-6.1-sol'); assert.ok(perfilArena(a.perfil).some(x=>x.includes('shell_environment_policy.set.HII_CODEX_MODEL'))) } finally { a.limpar() }
 assert.throws(()=>criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'hii-codex',modelo:'invalido\nconfig'}),/modelo inválido/)
})


test('timeout do sandbox encerra descendente com sessão própria', async t => {
 if (process.platform !== 'linux' || spawnSync('codex',['--version']).status !== 0) { t.skip('Codex CLI Linux indisponível'); return }
 const d=mkdtempSync(join(tmpdir(),'sandbox-timeout-')), w=join(d,'w'), auth=join(d,'auth');mkdirSync(w);writeFileSync(auth,'fake')
 const a=criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'codex-puro'})
 try {
  const script=`setsid /bin/sh -c 'printf ok > pronto; sleep 5; printf x > escapou' >/dev/null 2>&1 & i=0; while [ ! -f pronto ]; do [ "$i" -ge 40 ] && exit 18; i=$((i+1)); sleep 0.05; done; sleep 10`
  const args=['sandbox','-P','arena',...perfilArena(a.perfil),'-C',w,'--','sh','-c',script]
  const r=await run('codex',args,{cwd:w,timeoutMs:3000,env:a.env})
  assert.equal(r.timeout,true);assert.equal(existsSync(join(w,'pronto')),true)
  await new Promise(resolve=>setTimeout(resolve,3000));const escapou=existsSync(join(w,'escapou')); const preflight=await verificarPerfil({ambiente:a,workspace:w,gate:resolve('arena/codex/casos/simples/gate.test.mjs')}); assert.equal(preflight.descendenteTimeoutContido,!escapou); assert.equal(preflight.ok,!escapou)
 } finally {a.limpar()}
})


test('sandbox HII bloqueia conexão direta que um despacho interno precisaria', async t => {
 if (process.platform !== 'linux' || spawnSync('codex',['--version']).status !== 0) { t.skip('Codex CLI Linux indisponível'); return }
 const d=mkdtempSync(join(tmpdir(),'arena-rede-interna-')), w=join(d,'w'), auth=join(d,'auth');mkdirSync(w);writeFileSync(auth,'fake')
 const servidor=createServer(s=>s.end()); await new Promise((resolve,reject)=>{servidor.once('error',reject);servidor.listen(0,'127.0.0.1',resolve)})
 const a=criarAmbiente({workspace:w,repo:resolve('.'),authFile:auth,variante:'hii-codex'}), porta=String(servidor.address().port)
 const script="const s=require('node:net').connect(Number(process.argv[1]),'127.0.0.1');s.setTimeout(1000);s.on('connect',()=>process.exit(0));s.on('error',()=>process.exit(17));s.on('timeout',()=>process.exit(18))"
 try {
  const controle=spawnSync(process.execPath,['-e',script,porta],{encoding:'utf8',timeout:4000});assert.equal(controle.status,0,controle.stderr)
  const interno=spawnSync('codex',['sandbox','-P','arena',...perfilArena(a.perfil),'-C',w,'--',process.execPath,'-e',script,porta],{encoding:'utf8',timeout:5000,env:a.env})
  assert.ok([17,18].includes(interno.status),interno.stderr || interno.error?.message)
 } finally { a.limpar(); await new Promise(resolve=>servidor.close(resolve)); rmSync(d,{recursive:true,force:true}) }
})
