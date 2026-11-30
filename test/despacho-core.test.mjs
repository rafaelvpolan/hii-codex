import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pacoteComFront, lerElenco, decidirEspecs } from '../motor-core/lib/despacho.mjs'

test('detecção de frontend limita manifestos à árvore real do repositório', t => {
  const base = mkdtempSync(join(tmpdir(), 'hii-despacho-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const raiz = join(base, 'repo')
  const vizinho = join(base, 'repo-vizinho')
  mkdirSync(raiz)
  mkdirSync(vizinho)
  writeFileSync(join(vizinho, 'package.json'), JSON.stringify({ dependencies: { react: '1' } }))
  assert.equal(pacoteComFront(raiz, '../repo-vizinho/src/a.js'), false)
  symlinkSync(vizinho, join(raiz, 'externo'), 'dir')
  assert.equal(pacoteComFront(raiz, 'externo/src/a.js'), false)
  mkdirSync(join(raiz, 'pacote'))
  symlinkSync(join(vizinho, 'package.json'), join(raiz, 'pacote', 'package.json'))
  assert.equal(pacoteComFront(raiz, 'pacote/src/a.js'), false)
  writeFileSync(join(raiz, 'package.json'), JSON.stringify({ dependencies: { react: '1' } }))
  assert.equal(pacoteComFront(raiz, 'src/a.js'), true)
})


test('E-054: especialista só local não recebe escrita por padrão', t=>{
 const d=mkdtempSync(join(tmpdir(),'hii-elenco-local-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 mkdirSync(join(d,'.motor'))
 const local={id:'local-nao-confiavel',area:'geral',papel:'implementador',instrucao:'faça a tarefa',padrao:true,escopo:'escreve',ferramentas:'Bash'}
 writeFileSync(join(d,'.motor','especialistas.json'),JSON.stringify({especialistas:[local]}))
 const elenco=lerElenco(d), spec=decidirEspecs({arquivos:['arquivo.js']},elenco)[0]
 assert.equal(spec.escopo,'read-only');assert.equal(elenco.especialistas[0].ferramentas,undefined)
 assert.ok(elenco.avisos.some(x=>x.includes('escopo limitado a read-only')))
 delete local.escopo;writeFileSync(join(d,'.motor','especialistas.json'),JSON.stringify({especialistas:[local]}))
 assert.equal(decidirEspecs({arquivos:['arquivo.js']},lerElenco(d))[0].escopo,'read-only')
})
