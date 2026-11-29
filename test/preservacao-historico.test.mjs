import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decidirPreservacao } from '../motor-core/lib/preservacao.mjs'
import { erroDoPlanoNoReparo } from '../motor-core/lib/contratos.mjs'

function plano(valores) {
 const microtasks=[{id:'provar',titulo:'p',agente:'testador',dependeDe:[],arquivos:['core/src/a.spec.ts'],criterios:[],instrucao:'prove'},{id:'construir',titulo:'c',agente:'executor',dependeDe:[],arquivos:['core/src/a.ts'],criterios:[],instrucao:'construa'}]
 return {criterios:[],contratos:[{consumidor:'front',arquivos:['front/x.ts'],teste:'t',campos:[{nome:'code',unidade:'nenhuma',formato:'string',significado:'s',valores}]}],microtasks}
}
const tentativas=['provar','construir'].map(microtask=>({microtask,estado:'concluida',arvoreDoFecho:'a1',fingerprint:'f1'}))
const base={feitas:['provar','construir'],tentativas,ehProjetista:()=>false,mudouDesde:async()=>[]}

test('E-271: preservação de valores exige conferência contra o código',async()=>{
 const anterior=plano(['LIMITE_EXPORTACAO']),novo=plano(['limite_exportacao'])
 const ok=await decidirPreservacao({...base,anterior,novo,valoresConferem:()=>true})
 assert.deepEqual(ok.preservadas.map(x=>x.id),['provar','construir']);assert.deepEqual(ok.refeitas,[])
 const divergente=await decidirPreservacao({...base,anterior,novo,valoresConferem:()=>false})
 assert.deepEqual(divergente.preservadas,[]);assert.match(divergente.refeitas[0].motivo,/valores/)
 assert.deepEqual((await decidirPreservacao({...base,anterior,novo})).preservadas,[])
 for(const resposta of [{ok:false},'false',1]) assert.deepEqual((await decidirPreservacao({...base,anterior,novo,valoresConferem:()=>resposta})).preservadas,[])
 const outro=plano(['limite_exportacao']);outro.contratos[0].campos[0].nome='outro'
 assert.deepEqual((await decidirPreservacao({...base,anterior,novo:outro,valoresConferem:()=>true})).preservadas,[])
 assert.equal((await decidirPreservacao({...base,anterior,novo:anterior})).preservadas.length,2)
})

test('E-271: reparo sem diff que aponta erro de tabela identifica campo do plano',()=>{
 const divergencias=['contratos[0] (front) campo "code": o consumidor (front/x.ts) espera "LIMITE_EXPORTACAO"; o codigo da entrega nao tem "LIMITE_EXPORTACAO"']
 const resumo='Nao mudei nada: o codigo esta certo, o erro esta na tabela de contratos do plano.'
 const r=erroDoPlanoNoReparo({divergencias,resumo,semDiff:true})
 assert.equal(r.erroDoPlano,true);assert.match(r.mensagem,/reveja contratos\[0\]\.campos\[code\]\.valores/)
 assert.equal(erroDoPlanoNoReparo({divergencias,resumo,semDiff:false}).erroDoPlano,false)
 assert.equal(erroDoPlanoNoReparo({divergencias,resumo:'feito, ajustei.',semDiff:true}).erroDoPlano,false)
 assert.equal(erroDoPlanoNoReparo({divergencias:['[c-erro] outro erro'],resumo,semDiff:true}).erroDoPlano,false)
})
