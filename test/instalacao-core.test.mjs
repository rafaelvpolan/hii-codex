import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)))
test('E-287: instalação e comando da skill funcionam em caminho com espaços', t => {
  const temp = mkdtempSync(join(tmpdir(), 'hii-instalacao-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const clone = join(temp, 'clone com espacos')
  const home = join(temp, 'codex home')
  symlinkSync(repo, clone, 'dir')
  const env = { ...process.env, CODEX_HOME: home, HII_CODEX_HOME: clone }
  const instalado = spawnSync('bash', [join(clone, 'instalar.sh')], { env, encoding: 'utf8' })
  assert.equal(instalado.status, 0, instalado.stderr)
  for (const nome of ['hii', 'hii-plan', 'hii-review', 'hii-review-pr', 'hii-refinar']) {
    assert.match(readFileSync(join(home, 'skills', nome, 'SKILL.md'), 'utf8'), /name:/)
  }
  assert.match(readFileSync(join(home, 'skills', 'hii-plan', 'references', 'enxuto.md'), 'utf8'), /Concorrência e persistência/)
  assert.match(readFileSync(join(home, 'skills', 'hii', 'references', 'execucao-codex.md'), 'utf8'), /gate --execucao/)
  const modo = spawnSync('bash', ['-c', 'node "$HII_CODEX_HOME/bin/hii.mjs" modo "ajustar leitura" --arquivos src/a.js --json'], { env, encoding: 'utf8' })
  assert.equal(modo.status, 0, modo.stderr)
  assert.equal(typeof JSON.parse(modo.stdout), 'object')
  const skill = join(home, 'skills', 'hii-refinar', 'SKILL.md')
  writeFileSync(skill, 'conteúdo próprio')
  const repetido = spawnSync('bash', [join(clone, 'instalar.sh')], { env, encoding: 'utf8' })
  assert.notEqual(repetido.status, 0)
  assert.equal(readFileSync(skill, 'utf8'), 'conteúdo próprio')
})


test('instalação recusa origem incompleta antes de criar skills no destino', t => {
  const temp = mkdtempSync(join(tmpdir(), 'hii-instalacao-incompleta-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const clone = join(temp, 'clone'), home = join(temp, 'codex')
  cpSync(join(repo, 'instalar.sh'), join(temp, 'instalar.sh'))
  cpSync(join(repo, 'skills'), join(clone, 'skills'), { recursive: true })
  cpSync(join(temp, 'instalar.sh'), join(clone, 'instalar.sh'))
  rmSync(join(clone, 'skills', 'hii-refinar', 'SKILL.md'))
  const resultado = spawnSync('bash', [join(clone, 'instalar.sh')], { env: { ...process.env, CODEX_HOME: home }, encoding: 'utf8' })
  assert.notEqual(resultado.status, 0)
  assert.match(resultado.stderr, /origem ausente ou ilegível/)
  assert.equal(existsSync(join(home, 'skills')), false)
})


test('erro de cópia na preparação não publica instalação parcial', t => {
  const temp = mkdtempSync(join(tmpdir(), 'hii-instalacao-falha-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const home = join(temp, 'codex'), bin = join(temp, 'bin')
  mkdirSync(bin); writeFileSync(join(bin, 'cp'), '#!/bin/sh\nexit 1\n'); chmodSync(join(bin, 'cp'), 0o755)
  const resultado = spawnSync('bash', [join(repo, 'instalar.sh')], { env: { ...process.env, CODEX_HOME: home, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' })
  assert.notEqual(resultado.status, 0)
  assert.deepEqual(readdirSync(join(home, 'skills')), [])
})

test('trava de outra instalação é preservada e impede instalação concorrente', t => {
  const temp = mkdtempSync(join(tmpdir(), 'hii-instalacao-trava-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const home = join(temp, 'codex'), lock = join(home, 'skills', '.hii-install.lock')
  mkdirSync(lock, { recursive: true })
  const resultado = spawnSync('bash', [join(repo, 'instalar.sh')], { env: { ...process.env, CODEX_HOME: home }, encoding: 'utf8' })
  assert.notEqual(resultado.status, 0); assert.match(resultado.stderr, /trava pendente/)
  assert.deepEqual(readdirSync(join(home, 'skills')), ['.hii-install.lock'])
})


test('instalação recusa referências e dependências ausentes antes de criar destino', t => {
 const temp=mkdtempSync(join(tmpdir(),'hii-recursos-skill-'));t.after(()=>rmSync(temp,{recursive:true,force:true}));
 const clone=join(temp,'clone'),home=join(temp,'codex');mkdirSync(clone);cpSync(join(repo,'instalar.sh'),join(clone,'instalar.sh'));cpSync(join(repo,'skills'),join(clone,'skills'),{recursive:true});
 const recursos=['hii/references.md','hii/references/execucao-codex.md','hii-plan/references/enxuto.md','hii-review-pr/references/criterios-da-arena.md','hii-review-pr/references/arquitetura-de-dados.md','hii-review-pr/references/verificacao-local.md','hii-review-pr/ancoras.mjs','hii-review-pr/diff-git.mjs','hii-review-pr/pilha.mjs','hii-review-pr/triagem.mjs','hii-review-pr/ci-pilha.mjs'];
 for(const recurso of recursos){
  const arquivo=join(clone,'skills',recurso),original=readFileSync(arquivo);rmSync(arquivo);
  const r=spawnSync('bash',[join(clone,'instalar.sh')],{env:{...process.env,CODEX_HOME:home},encoding:'utf8'});
  assert.notEqual(r.status,0,recurso);assert.match(r.stderr,/Recurso da skill ausente ou ilegível/);assert.equal(existsSync(join(home,'skills')),false,recurso);writeFileSync(arquivo,original);
 }
});
