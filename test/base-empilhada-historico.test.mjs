import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { ramoEmpilhado } from '../motor-core/lib/git.mjs'
import { criteriosDoCodefox } from '../motor-core/lib/esqueleto.mjs'

test('E-278: identifica ramo local ancestral fora da base',async t=>{
 const d=mkdtempSync(join(tmpdir(),'hii-pilha-base-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 const git=(...a)=>execFileSync('git',['-c','user.name=Teste','-c','user.email=t@example.invalid',...a],{cwd:d,encoding:'utf8'}).trim()
 git('init','-q','-b','main');writeFileSync(join(d,'x'),'base');git('add','.');git('commit','-qm','base')
 git('switch','-qc','fatia-1');writeFileSync(join(d,'x'),'um');git('commit','-qam','um');const anterior=git('rev-parse','HEAD')
 git('switch','-qc','fatia-2');writeFileSync(join(d,'x'),'dois');git('commit','-qam','dois')
 const r=await ramoEmpilhado(d,'main',true);assert.equal(r.ramo,'fatia-1');assert.equal(r.sha,anterior)
 git('switch','-q','main');git('switch','-qc','direto');writeFileSync(join(d,'x'),'direto');git('commit','-qam','direto')
 assert.equal(await ramoEmpilhado(d,'main',true),null)
})


test('E-279: critérios podem ser selecionados por arquivo ou área',t=>{
 const d=mkdtempSync(join(tmpdir(),'hii-escopo-perfil-'));t.after(()=>rmSync(d,{recursive:true,force:true}))
 const yaml=['tools:','  core_lint:','    command: "node -e 0"','    paths: ["core/**"]','  empresa_lint:','    command: "node -e 1"','    paths: ["empresa/**"]'].join('\n')+'\n'
 writeFileSync(join(d,'.codefox.yaml'),yaml)
 assert.deepEqual(criteriosDoCodefox(d,[],['core/a.ts']).criterios.map(x=>x.id),['core_lint'])
 assert.deepEqual(criteriosDoCodefox(d,['empresa'],[]).criterios.map(x=>x.id),['empresa_lint'])
 assert.equal(criteriosDoCodefox(d).criterios.length,2)
})
