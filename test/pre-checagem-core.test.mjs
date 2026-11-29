import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comandoEscopado, ferramentaDe, arquivosParaAjustar, preChecarMicrotask, lintDosTestesDoProvar, modulosAusentes } from '../motor-core/lib/pre-checagem.mjs'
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


test('pré-checagem não executa comando em diretório symlinkado',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-cwd-')), w=join(d,'w'), ext=join(d,'ext'); mkdirSync(w); mkdirSync(ext); writeFileSync(join(ext,'x.js'),'x'); symlinkSync(ext,join(w,'atalho'))
 let chamadas=0
 const r=await preChecarMicrotask({raiz:w,microtask:{escopo:'escreve',arquivos:['atalho/x.js'],criterios:['lint']},criterios:[{id:'lint',comando:{binario:'eslint',argumentos:[],diretorio:'atalho'}}],executar:async()=>{chamadas++;return {}}})
 assert.equal(chamadas,0); assert.equal(r.rodados.length,0); assert.ok(r.pulados.length)
})


test('lint dos testes e diagnóstico recusam diretório symlinkado',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-lint-')), w=join(d,'w'), ext=join(d,'ext'); mkdirSync(w); mkdirSync(ext); writeFileSync(join(ext,'x.test.js'),'x'); symlinkSync(ext,join(w,'atalho'))
 let chamadas=0
 const r=await lintDosTestesDoProvar({raiz:w,testes:['atalho/x.test.js'],criterios:[{id:'lint',comando:{binario:'eslint',argumentos:[],diretorio:'atalho'}}],ehDeTeste:()=>false,executar:async()=>{chamadas++;return {}}})
 assert.equal(chamadas,0); assert.equal(r.rodados.length,0)
 assert.deepEqual(modulosAusentes("Cannot find module './missing' from 'x.test.js'",w,'atalho'),[])
})


test('não recorre ao comando inteiro quando arquivo é opção ambígua',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-opcao-')); writeFileSync(join(d,'--arquivo.js'),'x')
 let chamadas=0
 const r=await preChecarMicrotask({raiz:d,microtask:{escopo:'escreve',arquivos:['--arquivo.js'],criterios:['teste']},criterios:[{id:'teste',comando:{binario:'jest',argumentos:[],diretorio:'.'}}],executar:async()=>{chamadas++;return {}}})
 assert.equal(chamadas,0); assert.equal(r.rodados.length,0); assert.match(r.pulados[0],/ambiguo/)
})
