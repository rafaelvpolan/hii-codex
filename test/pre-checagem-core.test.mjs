import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, chmodSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comandoEscopado, comandoDeAjuste, ferramentaDe, arquivosParaAjustar, preChecarMicrotask, lintDosTestesDoProvar, modulosAusentes, motivoDaPreChecagem, comandosParaRodarAntesDeDevolver, regrasDoEslint, linhaDasVoltasDaPreChecagem } from '../motor-core/lib/pre-checagem.mjs'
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
 assert.equal(chamadas,0); assert.equal(r.rodados.length,0); assert.ok(r.pulados.length); assert.match(motivoDaPreChecagem(r),/inconclusiva/)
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
 assert.equal(chamadas,0); assert.equal(r.rodados.length,0); assert.match(r.pulados[0],/ambiguo/); assert.match(motivoDaPreChecagem(r),/inconclusiva/)
})

test('E-275: ferramentas após env mantêm atribuições e escopo', () => {
 const jest={binario:'/usr/bin/env',argumentos:['BABEL_ENV=test','NODE_ENV=test','./node_modules/.bin/jest','src/area'],diretorio:'pacote',timeoutMs:1000}
 const eslint={binario:'/usr/bin/env',argumentos:['./node_modules/.bin/eslint','src','--ext','.ts'],diretorio:'pacote',timeoutMs:1000}
 assert.deepEqual(comandoEscopado(jest,['pacote/src/a.ts']).argumentos,['BABEL_ENV=test','NODE_ENV=test','./node_modules/.bin/jest','--passWithNoTests','--findRelatedTests','src/a.ts'])
 assert.equal(ferramentaDe(jest),'jest'); assert.equal(ferramentaDe(eslint),'eslint')
 assert.deepEqual(comandoDeAjuste(eslint,['pacote/src/a.ts']).argumentos,['./node_modules/.bin/eslint','--fix','--ext','.ts','src/a.ts'])
})

test('E-275: executa critério não escopável quando há arquivo no diretório', async () => {
 const raiz=mkdtempSync(join(tmpdir(),'hii-e275-')); mkdirSync(join(raiz,'pacote','src'),{recursive:true}); writeFileSync(join(raiz,'pacote/src/a.ts'),'export const a = 1\n')
 const shell={binario:'bash',argumentos:['-lc','echo checagem'],diretorio:'pacote',timeoutMs:1000}
 const jest={binario:'/usr/bin/env',argumentos:['BABEL_ENV=test','NODE_ENV=test','./node_modules/.bin/jest','src/area'],diretorio:'pacote',timeoutMs:1000}
 const chamadas=[]; const executar=async (bin,args)=>{chamadas.push([bin,...args].join(' ')); return {stdout:'',stderr:'falha de teste',err:new Error('falha')}}
 const microtask={id:'construir',criterios:['tipos','testes'],arquivos:['pacote/src/a.ts']}
 const r=await preChecarMicrotask({raiz,criterios:[{id:'tipos',comando:shell},{id:'testes',comando:jest}],microtask,tocados:['pacote/src/a.ts'],executar})
 assert.equal(chamadas.length,2); assert.match(chamadas[0],/^bash -lc/); assert.match(chamadas[1],/BABEL_ENV=test NODE_ENV=test/)
 assert.deepEqual(r.rodados.map(x=>[x.criterio,x.ok]),[['tipos',false],['testes',false]])
 const fora=await preChecarMicrotask({raiz,criterios:[{id:'tipos',comando:{...shell,diretorio:'outro'}}],microtask,tocados:['pacote/src/a.ts'],executar})
 assert.deepEqual(fora.rodados,[])
})

test('caminho externo inexistente torna a pré-checagem inconclusiva',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-caminho-inseguro-'))
 const r=await preChecarMicrotask({raiz:d,microtask:{escopo:'escreve',arquivos:['../ausente.js'],criterios:['teste']},criterios:[{id:'teste',comando:{binario:'jest',argumentos:[],diretorio:'.'}}]})
 assert.match(motivoDaPreChecagem(r),/inconclusiva/); assert.equal(r.rodados.length,0)
})

test('comando de reparo preserva caminhos literais sem executar substituições de shell',async()=>{
 const raiz=mkdtempSync(join(tmpdir(),'hii-pre-shell-'))
 try {
  const pasta="pacote$(touch PWN)", arquivo="a'$(touch PWN2).js", binario=join(raiz,'eslint')
  mkdirSync(join(raiz,pasta));writeFileSync(join(raiz,pasta,arquivo),'x')
  writeFileSync(binario,'#!/bin/sh\nprintf "%s" "$1" > recebeu.txt\n');chmodSync(binario,0o755)
  const caminho=`${pasta}/${arquivo}`, executar=async()=>({stdout:'',stderr:'erro',err:new Error('falhou')})
  const r=await preChecarMicrotask({raiz,microtask:{arquivos:[caminho],criterios:['lint']},criterios:[{id:'lint',comando:{binario,argumentos:[],diretorio:pasta}}],executar})
  const comando=comandosParaRodarAntesDeDevolver(r)[0]
  assert.ok(comando);execFileSync('sh',['-c',comando],{cwd:raiz})
  assert.equal(readFileSync(join(raiz,pasta,'recebeu.txt'),'utf8'),arquivo)
  assert.equal(existsSync(join(raiz,'PWN')),false);assert.equal(existsSync(join(raiz,pasta,'PWN2')),false)
 } finally {rmSync(raiz,{recursive:true,force:true})}
})

test('E-210: pré-checagem identifica regras e registra voltas anteriores',()=>{
 assert.deepEqual(regrasDoEslint('   3:5  error  falha  react-hooks/refs\n   9:1  warning  aviso  react-hooks/exhaustive-deps'),['react-hooks/exhaustive-deps','react-hooks/refs'])
 assert.equal(linhaDasVoltasDaPreChecagem([{regras:['a']}]),'')
 const texto=linhaDasVoltasDaPreChecagem([{regras:['a']},{regras:['b']},{regras:['c']}])
 assert.match(texto,/volta 1: a/);assert.match(texto,/volta 2: b/);assert.doesNotMatch(texto,/volta 3/)
})

test('E-249: diagnóstico de módulos ausentes reconhece caminho relativo e alias sem sair do repositório',t=>{
 const d=mkdtempSync(join(tmpdir(),'hii-modulos-')), repo=join(d,'repo'), fora=join(d,'fora')
 t.after(()=>rmSync(d,{recursive:true,force:true}));mkdirSync(join(repo,'app','src'),{recursive:true});mkdirSync(fora)
 writeFileSync(join(repo,'app','tsconfig.json'),'{"compilerOptions":{"baseUrl":".","paths":{"@src/*":["src/*"]}}}')
 writeFileSync(join(repo,'app','src','existe.ts'),'export const x=1')
 const saida=["Cannot find module './faltante' from 'src/teste.spec.ts'", "Cannot find module './existe' from 'src/teste.spec.ts'", "src/teste.spec.ts(1,1): error TS2307: Cannot find module '@src/faltante' or its corresponding type declarations."].join('\n')
 assert.deepEqual(modulosAusentes(saida,repo,'app'),['app/src/faltante.ts'])
 symlinkSync(fora,join(repo,'app','src','fora'))
 assert.deepEqual(modulosAusentes("Cannot find module './fora/faltante' from 'src/teste.spec.ts'",repo,'app'),[])
 symlinkSync(join(fora,'nao-existe.ts'),join(repo,'app','src','arquivo.ts'))
 assert.deepEqual(modulosAusentes("Cannot find module './arquivo' from 'src/teste.spec.ts'",repo,'app'),[])
})
