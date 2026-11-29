import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lerConsumidor, problemaDosContratos } from '../motor-core/lib/contratos.mjs'

test('consumidor local não segue symlink que escapa da árvore', () => {
 const base=mkdtempSync(join(tmpdir(),'hii-consumidor-')), repo=join(base,'repo'), externo=join(base,'externo')
 try {
  mkdirSync(repo); mkdirSync(externo); writeFileSync(join(repo,'local.ts'),'export const a = 1'); writeFileSync(join(externo,'outro.ts'),'conteudo externo')
  symlinkSync(externo,join(repo,'atalho'))
  assert.equal(lerConsumidor(repo,'local.ts').ok,true)
  const fora=lerConsumidor(repo,'atalho/outro.ts'); assert.equal(fora.ok,false); assert.match(fora.erro,/fora da arvore/)
  assert.equal(lerConsumidor(repo,'inexistente.ts').ok,false)
 } finally {rmSync(base,{recursive:true,force:true})}
})

test('diagnóstico de consumidor ausente usa exemplo genérico', () => {
 const erro=problemaDosContratos({contratos:[{consumidor:''}]})
 assert.equal(erro.campo,'contratos[0].consumidor'); assert.match(erro.mensagem,/consumidor/)
})
