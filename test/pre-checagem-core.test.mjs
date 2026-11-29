import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comandoEscopado, ferramentaDe, arquivosParaAjustar } from '../motor-core/lib/pre-checagem.mjs'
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


test('ajuste recusa caminhos externos e symlinks',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-ajuste-')), w=join(d,'w'), ext=join(d,'externo'); mkdirSync(w); mkdirSync(ext)
 writeFileSync(join(w,'ok.js'),'ok'); writeFileSync(join(ext,'segredo.js'),'nao alterar'); symlinkSync(ext,join(w,'atalho'))
 assert.deepEqual(arquivosParaAjustar(w,['ok.js','../externo/segredo.js','atalho/segredo.js',join(ext,'segredo.js')],[]),['ok.js'])
 assert.deepEqual(arquivosParaAjustar(w,['atalho'],['atalho/segredo.js']),[])
})
