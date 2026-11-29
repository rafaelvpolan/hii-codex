import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { detectarPerfil, criteriosDoPerfil } from '../motor-core/lib/perfil.mjs'
import { contratoParaOsArquivos } from '../motor-core/lib/contrato-do-repo.mjs'

test('perfil detecta comando de teste declarado pelo repositório', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-perfil-')); writeFileSync(join(d,'package.json'),JSON.stringify({scripts:{test:'node --test'}}))
 const p=detectarPerfil(d); assert.equal(p.perfil.id,'node'); const c=criteriosDoPerfil(d,p.perfil).criterios
 assert.ok(c.some(x=>x.id==='test' && x.comando.binario==='npm' && x.obrigatorio))
})

test('contrato local injeta apenas seção que corresponde ao diff', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-contrato-')); mkdirSync(join(d,'.motor')); mkdirSync(join(d,'docs'))
 writeFileSync(join(d,'docs','regras.md'),'## Código\nValidar entrada.\n\n## Dados\nNão apagar dados.\n')
 writeFileSync(join(d,'.motor','contrato.json'),JSON.stringify({regras:[{id:'codigo',quando:'^src/',arquivo:'docs/regras.md',secoes:['^Código']},{id:'dados',quando:'^db/',arquivo:'docs/regras.md',secoes:['^Dados']}]}))
 const r=contratoParaOsArquivos(d,['src/app.js']); assert.match(r.texto,/Validar entrada/); assert.doesNotMatch(r.texto,/Não apagar dados/); assert.equal(r.truncado,false)
})

test('contrato genérico inclui AGENTS.md integral quando não há configuração instalada', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-'))
 try {
  writeFileSync(join(d,'AGENTS.md'),'Orientação inicial sem título.\n\n## Testes\nExecute os testes.\n')
  const r=contratoParaOsArquivos(d,['src/a.js'])
  assert.match(r.texto,/Orientação inicial sem título/); assert.match(r.texto,/Execute os testes/); assert.ok(r.citadas.some(x=>x.includes('AGENTS.md')))
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('contrato genérico não segue AGENTS.md apontando para fora do repositório', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-')), outro=mkdtempSync(join(tmpdir(),'hii-agents-externo-'))
 try {
  writeFileSync(join(outro,'instrucoes.md'),'Conteúdo de outro repositório')
  symlinkSync(join(outro,'instrucoes.md'),join(d,'AGENTS.md'))
  assert.doesNotMatch(contratoParaOsArquivos(d,['src/a.js']).texto,/Conteúdo de outro repositório/)
 } finally { rmSync(d,{recursive:true,force:true}); rmSync(outro,{recursive:true,force:true}) }
})
