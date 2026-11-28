import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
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
