import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comandoEscopado, ferramentaDe } from '../motor-core/lib/pre-checagem.mjs'
test('pré-checagem restringe eslint aos arquivos do pacote',()=>{
 const cmd={binario:'eslint',argumentos:['src','--max-warnings','0'],diretorio:'pacote'}
 assert.deepEqual(comandoEscopado(cmd,['pacote/a.js','outro/b.js']).argumentos,['--max-warnings','0','a.js'])
 assert.equal(comandoEscopado(cmd,['outro/b.js']),null)
 assert.equal(ferramentaDe({binario:'env',argumentos:['CI=1','eslint']}),'eslint')
})


test('não envia nome de arquivo como opção da ferramenta',()=>{
 for (const binario of ['eslint','prettier','jest']) {
  const cmd={binario,argumentos:[],diretorio:'.'}
  assert.equal(comandoEscopado(cmd,['--no-ignore.js']),null)
  assert.equal(comandoEscopado(cmd,['ok.js','--no-ignore.js']),null)
 }
})
