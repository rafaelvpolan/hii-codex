import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, symlinkSync, existsSync, lstatSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import { arvoreDoRefazer, comandoDosTestes, comandosDaProva, classificar, juizoDoVermelho, comoMudou } from '../motor-core/lib/vermelho.mjs'
test('refazer monta árvore descartável sem aceitar travessia',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-vermelho-')); const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'})
 git('init','-q');git('config','user.name','test');git('config','user.email','test@example.invalid')
 writeFileSync(join(d,'teste.js'),'export const valor=1\n');git('add','.');git('commit','-qm','base')
 for (const invalido of ['../fora','/tmp/fora','a/../../fora','C:\\fora']) await assert.rejects(arvoreDoRefazer(d,'HEAD',[invalido],['.']),/inválido/)
 await assert.rejects(arvoreDoRefazer(d,'HEAD',['teste.js'],['../fora']),/inválido/)
 const a=await arvoreDoRefazer(d,'HEAD',['teste.js'],['.'])
 try { assert.equal(readFileSync(join(a.dir,'teste.js'),'utf8'),'export const valor=1\n') } finally {a.limpar()}
})


test('não cria node_modules fora da árvore por diretório symlinkado',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-refazer-links-')),repo=join(d,'repo'),alvo=mkdtempSync(join(tmpdir(),'hii-alvo-')),nome=basename(alvo),origem=join(d,nome)
 mkdirSync(repo);mkdirSync(origem);mkdirSync(join(origem,'node_modules'));symlinkSync(`../${nome}`,join(repo,'link'))
 const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'});git('init','-q');git('config','user.name','test');git('config','user.email','test@example.invalid')
 writeFileSync(join(repo,'teste.js'),'export const valor=1\n');git('add','.');git('commit','-qm','base')
 const a=await arvoreDoRefazer(repo,'HEAD',['teste.js'],['link'])
 try {assert.equal(lstatSync(join(a.dir,'link')).isSymbolicLink(),true);assert.equal(existsSync(join(alvo,'node_modules')),false)} finally {a.limpar()}
})

test('E-246: posicional do Jest em regex restringe os testes alcançados',t=>{
 const raiz=mkdtempSync(join(tmpdir(),'hii-jest-regex-'));t.after(()=>rmSync(raiz,{recursive:true,force:true}));mkdirSync(join(raiz,'app'))
 writeFileSync(join(raiz,'app','jest.config.json'),JSON.stringify({testRegex:'\\.spec\\.ts$'}))
 const cmd={binario:'jest',argumentos:['--runInBand','(core/database|modules/system)/'],diretorio:'app'}
 const testes=['app/core/database/a.spec.ts','app/modules/system/b.spec.ts','app/core/other.spec.ts']
 const r=comandoDosTestes(cmd,testes,raiz)
 assert.deepEqual(r.alcance,testes.slice(0,2));assert.ok(r.comando.argumentos.includes('--runTestsByPath'))
})
test('E-247: config explícita filtra testes; config ilegível não comprova alcance',t=>{
 const raiz=mkdtempSync(join(tmpdir(),'hii-jest-config-'));t.after(()=>rmSync(raiz,{recursive:true,force:true}))
 mkdirSync(join(raiz,'app'));writeFileSync(join(raiz,'app','jest.json'),JSON.stringify({testRegex:'\\.int-spec\\.ts$'}))
 const arquivos=['app/a.int-spec.ts','app/a.spec.ts']
 const criterio={id:'integracao',obrigatorio:true,comando:{binario:'jest',argumentos:['--config','jest.json'],diretorio:'app'}}
 const r=comandosDaProva([criterio],arquivos,[],raiz)
 assert.deepEqual(r.foraDeAlcance,['app/a.spec.ts']);assert.deepEqual(r.comandos[0].argumentos,['--config','jest.json','--runTestsByPath','a.int-spec.ts'])
 const implicita={...criterio,comando:{...criterio.comando,argumentos:[]}}
 assert.deepEqual(comandosDaProva([implicita],arquivos,[],raiz).foraDeAlcance,arquivos)
 const ausente={...criterio,comando:{...criterio.comando,argumentos:['--config','inexistente.json']}}
 const desconhecido=comandosDaProva([ausente],arquivos,[],raiz)
 assert.deepEqual(desconhecido.foraDeAlcance,arquivos);assert.equal(desconhecido.comandos.length,0);assert.match(desconhecido.avisos.join(' '),/alcance inconclusivo/)
 const externo=join(raiz,'..','fora-jest-'+Date.now()+'.json');t.after(()=>rmSync(externo,{force:true}));writeFileSync(externo,JSON.stringify({testRegex:'.*'}));symlinkSync(externo,join(raiz,'app','fora.json'))
 symlinkSync(tmpdir(),join(raiz,'app','fora-dir'))
 const foraDir={...criterio,comando:{...criterio.comando,diretorio:'app/fora-dir'}}
 assert.deepEqual(comandosDaProva([foraDir],['app/fora-dir/a.spec.ts'],[],raiz).foraDeAlcance,['app/fora-dir/a.spec.ts'])
 for(const config of [externo,'fora.json']) {
  const suspeito={...criterio,comando:{...criterio.comando,argumentos:['--config',config]}}
  assert.deepEqual(comandosDaProva([suspeito],arquivos,[],raiz).foraDeAlcance,arquivos)
 }
})

test('prova não fica verde quando o runner informa zero testes com saída zero',()=>{
 for(const saida of ['No tests found, exiting with code 0','ℹ tests 0','no tests ran']) {
  assert.equal(classificar({exitCode:0,saida}).estado,'inconclusivo',saida)
  assert.equal(classificar({exitCode:1,saida}).estado,'inconclusivo',saida)
 }
 const pulados=['# tests 2','# pass 0','# fail 0','# cancelled 0','# skipped 1','# todo 1'].join('\n');
 assert.equal(classificar({exitCode:0,saida:pulados}).estado,'inconclusivo');
 assert.equal(classificar({exitCode:1,saida:pulados.replace('# fail 0','# fail 1')}).estado,'inconclusivo');
 assert.equal(classificar({exitCode:0,saida:'# tests 2\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 1\n# todo 0'}).estado,'inconclusivo');
 assert.equal(classificar({exitCode:0,saida:'1 test passed'}).estado,'verde')
 assert.equal(classificar({exitCode:1,saida:'AssertionError'}).estado,'vermelho')
})


test('E-094: reconhece critério de testes em português sem tratar lint como teste',async()=>{
 const { ehCriterioDeTeste }=await import('../motor-core/lib/vermelho.mjs')
 const c=id=>({id,comando:{binario:'npm',argumentos:['run',id]}})
 assert.equal(ehCriterioDeTeste(c('testes')),true)
 assert.equal(ehCriterioDeTeste(c('teste-unitario')),true)
 assert.equal(ehCriterioDeTeste(c('lint')),false)
})


test('prova do vermelho exige resultado válido para cada comando previsto', () => {
 const prova={semCriterio:false,foraDeAlcance:[],comandos:[{binario:'node'}]};
 const testes=['a.test.js'];
 assert.equal(juizoDoVermelho(prova,[],testes).ok,false);
 assert.equal(juizoDoVermelho(prova,[{estado:'inventado'}],testes).ok,false);
 assert.equal(juizoDoVermelho(prova,[{estado:'vermelho',exitCode:0}],testes).ok,false);
 assert.equal(juizoDoVermelho(prova,[{estado:'vermelho',exitCode:null}],testes).ok,false);
 assert.equal(juizoDoVermelho(prova,[{estado:'vermelho',exitCode:1,timeout:true}],testes).ok,false);
 assert.equal(juizoDoVermelho(prova,[{estado:'vermelho',exitCode:1,timeout:false}],testes).ok,true);
});


test('formatação segura compara sintaxe e preserva diferenças semânticas', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ast-'));execFileSync('git',['init','-q',d]);
 try {
  const blob=texto=>execFileSync('git',['-C',d,'hash-object','-w','--stdin'],{input:texto,encoding:'utf8'}).trim();
  const antes=blob("function f(x){return x + 1;}\n");
  assert.equal(await comoMudou(d,'x.test.js',antes,blob("function f ( x ) {\n  return x + 1\n}\n")),'formatacao');
  assert.equal(await comoMudou(d,'x.test.js',antes,blob("function f(x){return x + 2;}\n")),'conteudo');
  assert.equal(await comoMudou(d,'x.test.js',antes,blob("function f(x){return\n x + 1;}\n")),'conteudo');
  const regex=blob("const r = /a b/;\n");assert.equal(await comoMudou(d,'x.test.js',regex,blob("const r=/ab/;\n")),'conteudo');
  const comentario=blob("// istanbul ignore next\nfunction f(){return 1}\n");
  assert.equal(await comoMudou(d,'x.test.js',comentario,blob("// istanbul ignore file\nfunction f(){return 1}\n")),'conteudo');
  assert.equal(await comoMudou(d,'x.test.py',antes,blob("function f (x){return x+1}\n")),'conteudo');
 } finally {rmSync(d,{recursive:true,force:true});}
});
