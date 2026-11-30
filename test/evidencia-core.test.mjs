import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fingerprintDoTrabalho, coletarEvidencias, relatorioConsistente, evidenciaAtual, arquivoDeEvidencias } from '../motor-core/lib/evidencias.mjs'

test('fingerprint inclui arquivos novos sem alterar o índice do usuário', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-fp-')); const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'}).trim()
 git('init','-q'); writeFileSync(join(d,'base.txt'),'base'); git('add','base.txt'); git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base')
 writeFileSync(join(d,'staged.txt'),'staged'); git('add','staged.txt'); const antes=git('diff','--cached','--name-only')
 const a=await fingerprintDoTrabalho(d); writeFileSync(join(d,'novo.txt'),'primeiro'); const b=await fingerprintDoTrabalho(d); writeFileSync(join(d,'novo.txt'),'segundo'); const c=await fingerprintDoTrabalho(d)
 assert.notEqual(a,b); assert.notEqual(b,c); assert.equal(git('diff','--cached','--name-only'),antes)
})

const plano = () => ({ versao:1,id:'exec1',repo:'dono/repo',sessaoId:'exec1',objetivo:'fazer X',risco:'low', criterios:[{id:'teste',descricao:'teste passa',obrigatorio:true,comando:{binario:'node',argumentos:['-e','process.exit(0)'],diretorio:'.',timeoutMs:10000}}],microtasks:[{id:'m1',titulo:'t',instrucao:'i',agente:'a',dependeDe:[],arquivos:[],criterios:['teste']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'} })

test('evidência exige sucesso do comando e fica inconclusiva se a árvore muda', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ev-')), saida=mkdtempSync(join(tmpdir(),'hii-rel-')); execFileSync('git',['init','-q',d]); const p=plano()
 const ok=async()=>({stdout:'ok',stderr:'',err:null,timeout:false})
 const a=await coletarEvidencias(p,1,d,saida,ok); assert.equal(a.aprovado,true); assert.equal(relatorioConsistente(a,{plano:p,revisao:1}),true)
 const mudar=async()=>{writeFileSync(join(d,'novo.txt'),'mudança');return ok()}
 const b=await coletarEvidencias(p,2,d,saida,mudar); assert.equal(b.aprovado,false); assert.equal(b.evidencias[0].estado,'inconclusivo')
})


test('critério de testes com zero casos não aprova evidência', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ev-zero-')),saida=mkdtempSync(join(tmpdir(),'hii-rel-zero-'));
 execFileSync('git',['init','-q',d]);const p=plano();
 const runner=join(saida,'vitest');writeFileSync(runner,"#!/bin/sh\nprintf 'No tests found, exiting with code 0\\n'\n");chmodSync(runner,0o755);
 p.criterios[0].comando={binario:runner,argumentos:['run'],diretorio:'.',timeoutMs:10000};
 const r=await coletarEvidencias(p,1,d,saida);
 assert.equal(r.aprovado,false);assert.equal(r.evidencias[0].estado,'inconclusivo');assert.match(r.evidencias[0].saida,/nenhum teste rodou/);
});


test('vigência exige plano e recusa relatório alterado ou inconsistente', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ev-verifica-')),saida=mkdtempSync(join(tmpdir(),'hii-rel-verifica-'));
 execFileSync('git',['init','-q',d]);const p=plano();
 const r=await coletarEvidencias(p,1,d,saida,async()=>({stdout:'ok',stderr:'',err:null,timeout:false}));
 const vigente=()=>evidenciaAtual(saida,p.id,1,d,null,p);
 assert.equal(await vigente(),true);assert.equal(await evidenciaAtual(saida,p.id,1,d),false);
 const arquivo=arquivoDeEvidencias(saida,p.id,1);
 const salvar=x=>writeFileSync(arquivo,JSON.stringify(x));
 const falha=structuredClone(r);falha.evidencias[0].estado='reprovado';falha.evidencias[0].exitCode=1;salvar(falha);
 assert.equal(relatorioConsistente(falha,{plano:p,revisao:1}),false);assert.equal(await vigente(),false);
 const adulterado=structuredClone(r);adulterado.evidencias[0].comando=['outro'];salvar(adulterado);assert.equal(await vigente(),false);
 const ausente=structuredClone(r);ausente.evidencias[0]=null;salvar(ausente);assert.equal(await vigente(),false);
 salvar(r);writeFileSync(join(d,'mudou.txt'),'mudou');assert.equal(await vigente(),false);
 writeFileSync(arquivo,'{');assert.equal(await vigente(),false);
});


test('critério com todos os testes ignorados não aprova evidência', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ev-skip-')),saida=mkdtempSync(join(tmpdir(),'hii-rel-skip-'));
 execFileSync('git',['init','-q',d]);const p=plano();
 writeFileSync(join(d,'ignorado.test.cjs'),"const {test}=require('node:test'); test.skip('cancelamento',()=>{});\n");
 p.criterios[0].comando={binario:process.execPath,argumentos:['--test','--test-reporter=tap','ignorado.test.cjs'],diretorio:'.',timeoutMs:10000};
 const r=await coletarEvidencias(p,1,d,saida);
 assert.equal(r.aprovado,false);assert.equal(r.evidencias[0].estado,'inconclusivo');assert.match(r.evidencias[0].saida,/nenhum teste rodou/);
});


test('critério parcialmente ignorado não aprova evidência', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-ev-parcial-')),saida=mkdtempSync(join(tmpdir(),'hii-rel-parcial-'));
 execFileSync('git',['init','-q',d]);const p=plano();
 writeFileSync(join(d,'parcial.test.cjs'),"const {test}=require('node:test');test('ignorado',{skip:true},()=>{});test('ativo',()=>{});\n");
 p.criterios[0].comando={binario:process.execPath,argumentos:['--test','--test-reporter=tap','parcial.test.cjs'],diretorio:'.',timeoutMs:10000};
 const r=await coletarEvidencias(p,1,d,saida);
 assert.equal(r.aprovado,false);assert.equal(r.evidencias[0].estado,'inconclusivo');assert.match(r.evidencias[0].saida,/testes ignorados/);
});
