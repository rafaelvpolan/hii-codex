import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { portoesDoPr, escopoDoPr, aprovacoesDoPr, linhaDasAprovacoes, planoDeVerificacao } from '../motor-core/lib/review-pr.mjs'
import { resumirSaida, querResumo } from '../motor-core/lib/saida-curta.mjs'

test('portões recusam PR fechado, rascunho e mergeado', () => {
 const pr = { state: 'OPEN', isDraft: false, reviews: [] }
 assert.equal(portoesDoPr(pr).revisar, true)
 for (const mudanca of [{ state: 'CLOSED' }, { isDraft: true }, { mergedAt: '2026-01-01' }]) assert.equal(portoesDoPr({ ...pr, ...mudanca }).revisar, false)
})
test('arquivo de documentação em pasta de testes conta uma única vez', () => {
 const dir = mkdtempSync(join(tmpdir(), 'hii-pr-'))
 try {
  const resultado = escopoDoPr(dir, ['test/README.md', 'docs/guia.md', 'src/main.js'])
  assert.equal(resultado.teste, 1)
  assert.equal(resultado.doc, 1)
  assert.equal(resultado.producao, 1)
 } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('resumo preserva saída estruturada quando solicitado', () => {
 assert.equal(querResumo('revisar', ['--plano-json']), false)
 assert.equal(querResumo('revisar', ['--detalhe']), false)
 assert.equal(resumirSaida('revisar', 'resultado curto'), 'resultado curto')
})


test('E-197: aprovação antiga é informativa e não encerra revisão do head',()=>{
 const head='a'.repeat(40),antigo='b'.repeat(40)
 const pr={state:'OPEN',isDraft:false,headRefOid:head,reviews:[
  {author:{login:'ana'},state:'APPROVED',submittedAt:'2026-01-01T00:00:00Z',commit:{oid:antigo}},
  {author:{login:'bia'},state:'APPROVED',submittedAt:'2026-01-02T00:00:00Z',commit:{oid:head}},
  {author:{login:'ana'},state:'COMMENTED',submittedAt:'2026-01-03T00:00:00Z'},
 ]}
 const aprov=aprovacoesDoPr(pr);assert.deepEqual(aprov.map(a=>[a.login,a.noHead]),[['ana',false],['bia',true]])
 assert.match(linhaDasAprovacoes(aprov,head),/ana @bbbbbbb \(anterior ao head aaaaaaa\)/)
 assert.equal(portoesDoPr(pr).revisar,true)
 const desfeita={...pr,reviews:[...pr.reviews,{author:{login:'ana'},state:'CHANGES_REQUESTED',submittedAt:'2026-01-04T00:00:00Z'}]}
 assert.deepEqual(aprovacoesDoPr(desfeita).map(a=>a.login),['bia'])
 assert.match(linhaDasAprovacoes(aprovacoesDoPr({latestReviews:[{author:{login:'ana'},state:'APPROVED'}]}),head),/commit nao informado/)
})


test('resumo declara achados adicionais que não foram exibidos',()=>{
 const achados=Array.from({length:10},(_,i)=>({classe:'c-erro',trecho:`erro ${i}`}))
 for(const texto of ['ok','AVISO: '+ 'x'.repeat(700)]){
  const r=resumirSaida('revisar',texto,{achados})
  assert.match(r,/2 achado\(s\) não exibido\(s\)/)
  assert.match(r,/erro 7/); assert.doesNotMatch(r,/erro 8/)
 }
})


test('resumo distingue arquivos homônimos em pastas diferentes', () => {
 const achados = [{classe: 'c-erro', trecho: 'src/api/index.ts:12 e src/ui/index.ts:34 divergem'}]
 const r = resumirSaida('revisar', 'ok', {achados})
 assert.match(r, /\[c-erro\] src\/api\/index\.ts:12, src\/ui\/index\.ts:34/)
 assert.match(r, /achados \(classe, onde\)/)
})


test('resumo concilia nome declarado e caminho completo sem perder localização', () => {
 const achados=[{classe:'c-erro',arquivos:['x.mjs'],trecho:'app/x.mjs:12 o catch engole o erro'}];
 const r=resumirSaida('revisar','ok',{achados});
 assert.match(r,/\[c-erro\] x\.mjs:12 — app\/x\.mjs:12/);
});


test('plano de revisão preserva custo desconhecido e identifica equivalente de API',()=>{
 const d={pr:{number:1,title:'ajuste',author:{login:'teste'},headRefName:'a',baseRefName:'b',changedFiles:1,additions:1,deletions:0},criterios:[],portao:{motivo:'aberto',aprovaram:[]},passada:1,escopo:{pacotes:[],producao:1,teste:0,doc:0},links:[],contrato:{citadas:[]},lentes:[]};
 for(const valor of [undefined,null,1.25,{equivalenteApiUsd:NaN},{equivalenteApiUsd:Infinity},{equivalenteApiUsd:-1}]){
  const texto=planoDeVerificacao({...d,estimativa:valor});assert.match(texto,/API: desconhecido/);assert.doesNotMatch(texto,/US\$/);
  assert.match(texto,/ainda nao integra/);assert.doesNotMatch(texto,/hii review-pr <alvo>/);
 }
 const texto=planoDeVerificacao({...d,estimativa:{equivalenteApiUsd:1.25}});assert.match(texto,/EQUIVALENTE ESTIMADO DE API: ~US\$ 1\.25/);assert.match(texto,/nao representa cobranca/);
});
