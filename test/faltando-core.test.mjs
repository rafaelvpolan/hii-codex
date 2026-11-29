import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { guardaDeCodigoFaltando } from '../motor-core/lib/faltando.mjs'
test('detecta arquivo prometido ausente e importação sem destino',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-faltando-'))
 writeFileSync(join(d,'app.js'),"import { x } from './nao-existe.js'\n")
 const r=guardaDeCodigoFaltando(d,[{id:'a',arquivos:['app.js','prometido.js']}])
 assert.ok(r.achados.some(a=>a.tipo==='arquivo-prometido-que-nao-existe'))
 assert.ok(r.achados.some(a=>a.tipo==='import-sem-destino'))
})
