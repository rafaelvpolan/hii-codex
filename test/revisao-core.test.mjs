import { achadosDoVeredito, achadosDaRodada, achadoEfetivo } from '../motor-core/lib/achados.mjs'
import { decidirPeloVeredito, promptDoZambot } from '../motor-core/lib/zambot.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { juntarLentes, despacharLentes, TODAS_AS_LENTES, marcarLentesAusentes, podePromoverAprendizado, promptDaLente, criteriosHistoricosDaLente } from '../motor-core/lib/revisao.mjs'
test('consolidação não aprova ausência ou veredito inválido',()=>{
 assert.throws(()=>juntarLentes([]),/ausentes/)
 assert.throws(()=>juntarLentes([{lente:{id:'x'},veredito:{verdict:'invalido'}}]),/inválido/)
 const r=juntarLentes([{lente:{id:'x'},veredito:{verdict:'APPROVED',reason:'ok'}},{lente:{id:'y'},veredito:{verdict:'BLOCKED',reason:'erro',criterio:'c-seguranca'}}])
 assert.equal(r.verdict,'BLOCKED')
})
test('despacha lentes com sandbox somente leitura',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-revisao-')),bin=join(d,'fake')
 const v=JSON.stringify({verdict:'APPROVED',reason:'ok',criterio:'',questions:[]})
 const ev=[{type:'item.completed',item:{type:'agent_message',text:v}},{type:'turn.completed',usage:{input_tokens:1,output_tokens:1}}]
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\\n' '${ev.map(JSON.stringify).join("' '")}'\n`); chmodSync(bin,0o755)
 const antes=process.env.HII_CODEX_BIN;process.env.HII_CODEX_BIN=bin
 try {const r=await despacharLentes({raiz:d,dir:d,rotulo:'r',objetivo:'avaliar',diff:'',lentes:TODAS_AS_LENTES.slice(0,2)});assert.equal(r.length,2);assert.ok(r.every(x=>x.r.ok && x.spec.escopo==='read-only'))}
 finally {if(antes===undefined)delete process.env.HII_CODEX_BIN;else process.env.HII_CODEX_BIN=antes}
})


test('limite inválido não elimina a revisão silenciosamente',()=>{
 const modulo=pathToFileURL(resolve('motor-core/lib/revisao.mjs')).href
 for(const valor of ['0','-1','abc','1.5']) {
  const r=spawnSync(process.execPath,['--input-type=module','-e',`await import(${JSON.stringify(modulo)})`],{encoding:'utf8',env:{...process.env,MOTOR_MAX_LENTES:valor}})
  assert.notEqual(r.status,0); assert.match(r.stderr,/inteiro positivo/)
 }
})


test('lente ausente ou cortada impede aprovação completa',()=>{
 const v={verdict:'APPROVED',reason:'ok'}
 assert.equal(marcarLentesAusentes(v,[]),v)
 const r=marcarLentesAusentes(v,['seguranca']);assert.equal(r.verdict,'CONDITIONAL');assert.equal(r.coberturaIncompleta,true)
 assert.equal(marcarLentesAusentes({...v,verdict:'BLOCKED'},['dados']).verdict,'BLOCKED')
})


test('cobertura incompleta para o gate e impede promoção de aprendizado',()=>{
 const v=marcarLentesAusentes({verdict:'APPROVED',reason:'ok'},['seguranca'])
 assert.equal(decidirPeloVeredito({},v).acao,'parar')
 const completos=[{ok:true,fonte:'structured_output'}]
 assert.equal(podePromoverAprendizado('lentes',completos,[],false),true)
 assert.equal(podePromoverAprendizado('lentes',completos,['seguranca'],false),false)
 assert.equal(podePromoverAprendizado('lentes',completos,[],true),false)
 assert.equal(podePromoverAprendizado('lentes',[...completos,{ok:false}],[],false),false)
 assert.equal(podePromoverAprendizado('lentes',[],[],false),false)
})

test('E-232: lentes e gate distinguem lacuna de teste de defeito demonstrado',()=>{
 const diff={nomes:'src/a.js',patch:'+const a=1'}
 const prompts=[promptDoZambot('ajustar',diff),promptDaLente({id:'qualidade',pergunta:'revise'},'ajustar',diff)]
 for(const texto of prompts) {
  assert.match(texto,/Lacuna de teste, documentacao e melhoria, por si so, nao levam classe de correcao/)
  assert.match(texto,/se revelarem defeito, descreva e fundamente o defeito/)
 }
})

test('E-232: classe de correção conserva severidade alta e veredito original',()=>{
 const v={verdict:'CONDITIONAL',reason:'[c-erro] perda de dado em src/a.js:1',criterio:'c-erro'}
 const itens=achadosDoVeredito(v,['c-erro'])
 assert.equal(itens.length,1);assert.equal(itens[0].severidade,'alta');assert.equal(itens[0].vereditoOriginal,'CONDITIONAL')
 const legado=achadosDaRodada({verdict:'CONDITIONAL',correcao:['c-erro'],reason:'erro'})
 assert.equal(legado[0].severidade,'alta');assert.equal(legado[0].vereditoOriginal,'CONDITIONAL')
})

test('E-232: achado legado contraditório não desaparece como observação',()=>{
 const legado={classe:'c-erro',severidade:'media',observacao:true,trecho:'falha de dados'}
 const [normalizado]=achadosDaRodada({achados:[legado]})
 assert.equal(normalizado.severidade,'alta');assert.equal(normalizado.severidadeOriginal,'media')
 assert.equal(normalizado.inconsistenciaClasse,true);assert.equal(achadoEfetivo(normalizado),true)
 assert.equal(legado.severidade,'media');assert.equal(legado.observacao,true);assert.equal(achadoEfetivo(legado),true)
 assert.equal(achadoEfetivo({...normalizado,decidido:true}),false)
})


test('critérios históricos entram apenas na lente correspondente',()=>{
 const diff={nomes:'src/a.js',patch:'+a'}
 const qualidade=promptDaLente({id:'qualidade',pergunta:'revise'},'ajustar',diff)
 const dados=promptDaLente({id:'dados',pergunta:'revise'},'ajustar',diff)
 assert.match(qualidade,/Borda de entrada/)
 assert.doesNotMatch(qualidade,/Oráculo real|As cinco perguntas/)
 assert.match(dados,/Oráculo real/)
 assert.match(dados,/As cinco perguntas/)
 assert.doesNotMatch(dados,/Borda de entrada/)
 assert.equal(criteriosHistoricosDaLente('../dados'),'')
})


test('E-285: revisão de paridade exige oráculo real e explicita limites da prova', async()=>{
 const { readFile } = await import('node:fs/promises')
 const ref = await readFile(new URL('../skills/hii/references.md',import.meta.url),'utf8')
 const review = await readFile(new URL('../skills/hii-review/SKILL.md',import.meta.url),'utf8')
 const criterios = await readFile(new URL('../skills/hii-review-pr/references/criterios-da-arena.md',import.meta.url),'utf8')
 for(const texto of [ref,review,criterios]) { assert.match(texto,/oráculo real/i); assert.match(texto,/regimes/i) }
 const lente=TODAS_AS_LENTES.find(l=>l.id==='dados')
 const prompt=promptDaLente(lente,'paridade',{nomes:'a.sql',patch:'+x'})
 assert.match(prompt,/ORACULO REAL/); assert.match(prompt,/dois oraculos independentes/); assert.match(prompt,/regimes que a base nao exercita/)
})


test('prompt do gate utiliza critérios fornecidos para a rodada', () => {
 const criterios = { versao: 42, criterios: [{ id: 'c-teste', titulo: 'Teste', checa: 'regra da rodada', classe: 'correcao' }], cenarios: [] };
 const prompt = promptDoZambot('objetivo', { nomes: 'a.js', patch: '+x' }, { criterios });
 assert.match(prompt, /review-criteria\.json v42/);
 assert.match(prompt, /regra da rodada/);
});
