import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { grafoDoDiff } from '../motor-core/lib/grafo-do-diff.mjs'
import { contextoDeIndependencia, independentes } from '../motor-core/lib/independencia.mjs'

function projeto(t) {
 const raiz=mkdtempSync(join(tmpdir(),'hii-alias-'))
 t.after(()=>rmSync(raiz,{recursive:true,force:true}))
 mkdirSync(join(raiz,'src'))
 writeFileSync(join(raiz,'src/a.ts'),"import {b} from '@app/b'\n")
 writeFileSync(join(raiz,'src/b.ts'),'export const b=1\n')
 const a={id:'a',arquivos:['src/a.ts']}, b={id:'b',arquivos:['src/b.ts']}
 return {raiz,a,b,decidir:()=>independentes(a,b,contextoDeIndependencia(raiz,[a,b]))}
}
test('aliases de configurações reconhecidas são reunidos antes de decidir a independência', t=>{
 const p=projeto(t)
 writeFileSync(join(p.raiz,'tsconfig.json'),JSON.stringify({compilerOptions:{paths:{'@outro/*':['outro/*']}}}))
 writeFileSync(join(p.raiz,'tsconfig.app.json'),JSON.stringify({compilerOptions:{paths:{'@app/*':['src/*']}}}))
 const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/importa/)
})
test('configuração de alias inválida impede concluir que tarefas são independentes', t=>{
 const p=projeto(t)
 writeFileSync(join(p.raiz,'tsconfig.json'),'{"compilerOptions": /* não terminou')
 const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/inconclusiva/)
})
test('herança e referências de configuração não resolvidas impedem prova de independência', t=>{
 for(const config of [{extends:'./base.json'},{references:[{path:'./outro'}]}]){
  const p=projeto(t); writeFileSync(join(p.raiz,'tsconfig.json'),JSON.stringify(config))
  const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/não resolvidas/)
 }
})

test('destinos alternativos de alias são todos considerados na prova de independência', t=>{
 const p=projeto(t)
 mkdirSync(join(p.raiz,'outro')); writeFileSync(join(p.raiz,'outro/b.ts'),'export const b=2')
 writeFileSync(join(p.raiz,'tsconfig.json'),JSON.stringify({compilerOptions:{paths:{'@app/*':['outro/*','src/*']}}}))
 const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/importa/)
})

test('aliases de configuração em subprojeto impedem paralelizar arquivos dependentes', t=>{
 const p=projeto(t)
 writeFileSync(join(p.raiz,'src/tsconfig.json'),JSON.stringify({compilerOptions:{paths:{'@app/*':['./*']}}}))
 const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/importa/)
})
test('configuração inválida em subprojeto impede provar independência', t=>{
 const p=projeto(t)
 writeFileSync(join(p.raiz,'src/tsconfig.json'),'{ inválido')
 const r=p.decidir(); assert.equal(r.independente,false); assert.match(r.motivo,/inconclusiva.*src/)
})

test('grafo registra destinos alternativos e avisa quando há configuração inválida', t=>{
 const p=projeto(t); mkdirSync(join(p.raiz,'outro')); writeFileSync(join(p.raiz,'outro/b.ts'),'export const b=2')
 writeFileSync(join(p.raiz,'tsconfig.json'),JSON.stringify({compilerOptions:{paths:{'@app/*':['outro/*','src/*']}}}))
 const arquivos=['src/a.ts','src/b.ts','outro/b.ts']; const completo=grafoDoDiff(p.raiz,arquivos)
 assert.deepEqual(completo.avisos,[]); assert.ok(completo.arestas.some(([a,b])=>a==='src/a.ts' && b==='src/b.ts'))
 assert.ok(completo.arestas.some(([a,b])=>a==='src/a.ts' && b==='outro/b.ts'))
 writeFileSync(join(p.raiz,'tsconfig.json'),'{ inválido')
 assert.match(grafoDoDiff(p.raiz,arquivos).avisos.join(' '),/interpretado/)
})

test('arquivo previsto ainda ausente não prova independência de outra microtask', t=>{
 const p=projeto(t)
 const nova={id:'nova',arquivos:['src/nova.ts']}
 const r=independentes(nova,p.b,contextoDeIndependencia(p.raiz,[nova,p.b]))
 assert.equal(r.independente,false); assert.match(r.motivo,/nao consegui ler os imports/)
})

test('imports sem espaços e reexportações são detectados pela análise sintática', t=>{
 const p=projeto(t)
 for(const codigo of ["import{b}from'./b'", "export{b}from'./b'", "import type{B}from'./b'"]){
  writeFileSync(join(p.raiz,'src/a.ts'),codigo)
  const r=p.decidir(); assert.equal(r.independente,false,codigo); assert.match(r.motivo,/importa/)
 }
})
test('import dinâmico não literal ou sintaxe inválida não prova independência', t=>{
 const p=projeto(t)
 for(const codigo of ["import(caminho)", "require(caminho)", "import {"]){
  writeFileSync(join(p.raiz,'src/a.ts'),codigo)
  const r=p.decidir(); assert.equal(r.independente,false,codigo); assert.match(r.motivo,/nao consegui ler/)
 }
})
test('imports aparentes em comentários e strings não criam dependência falsa', t=>{
 const p=projeto(t)
 writeFileSync(join(p.raiz,'src/a.ts'),"// import './b'\nconst texto = \"import './b'\"")
 assert.equal(p.decidir().independente,true)
})
