import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarPlano } from '../motor-core/lib/contrato.mjs'
import { tiposDaEntrega, requisitosImplicitos, avisosDosRequisitos, coberturaDosRequisitos } from '../motor-core/lib/requisitos.mjs'

function plano(extra={},objetivo='Exportar arquivo CSV por job e fornecer link assinado') {
 return {versao:1,id:'p1',sessaoId:'s1',repo:'o/r',objetivo,risco:'low',criterios:[{id:'teste',descricao:'testes',obrigatorio:true}],microtasks:[{id:'m1',titulo:'export',instrucao:objetivo,agente:'implementador',arquivos:['src/export.ts'],dependeDe:[],criterios:['teste']}],rollout:{ativacao:'a',sucesso:'s',interrupcao:'i',reversao:'r'},...extra}
}
const linhas=[
 {requisito:'criar o export e devolver identificador',teste:'cria o export'},
 {requisito:'consultar o status do export',teste:'consulta status'},
 {requisito:'cancelar o export em andamento',teste:'cancela export'},
 {requisito:'abandono: sair da tela cancela o job',criterio:'teste'},
 {requisito:'expirar e limpar arquivo',teste:'limpa arquivo'},
 {requisito:'falha do job chega ao cliente',teste:'falha do job'},
 {requisito:'repeticao idempotente',teste:'idempotente'},
]

test('E-288: identifica tipos e requisitos implícitos do ciclo de vida',()=>{
 assert.deepEqual(tiposDaEntrega(plano()),['assincrono'])
 const tipos=tiposDaEntrega(plano({},'GET /api/items com listagem paginada'))
 assert.ok(tipos.includes('lista'));assert.ok(tipos.includes('endpoint'))
 assert.deepEqual(requisitosImplicitos(['assincrono']).map(x=>x.chave),['criar','consultar','cancelar','abandono','expirar','falha','idempotente'])
})

test('E-288: recusa requisito sem prova e ausência de cancelar',()=>{
 const semProva=[...linhas.slice(0,6),{requisito:'repeticao idempotente'}]
 assert.throws(()=>validarPlano(plano({requisitos:semProva})),/SEM PROVA/)
 assert.throws(()=>validarPlano(plano({requisitos:linhas.filter(x=>!x.requisito.includes('cancel'))})),/cancelar/)
 assert.doesNotThrow(()=>validarPlano(plano({requisitos:linhas})))
 assert.ok(avisosDosRequisitos(plano()).length)
})

test('E-288: evidência de critério ausente não pode provar requisito',()=>{
 const p=plano({requisitos:[{requisito:'abandono',criterio:'teste'}]})
 const faltando=coberturaDosRequisitos(p,{textoDosTestes:''})
 assert.equal(faltando.conferido,true);assert.equal(faltando.semProva.length,1)
 assert.match(faltando.semProva[0],/evidência|evidencias/i)
 assert.equal(coberturaDosRequisitos(p,{textoDosTestes:'',evidencias:[]}).semProva.length,1)
 assert.equal(coberturaDosRequisitos(p,{textoDosTestes:'',evidencias:[{criterio:'teste',estado:'reprovado'}]}).semProva.length,1)
 assert.equal(coberturaDosRequisitos(p,{textoDosTestes:'',evidencias:[{criterio:'teste',estado:'aprovado'}]}).semProva.length,0)
})

test('requisito não é coberto por teste pulado ou título de grupo',()=>{
 const p=plano({requisitos:[{requisito:'cancelar',teste:'cancelamento seguro'}]})
 for(const linha of ["test.skip('cancelamento seguro', () => {})", "test.todo('cancelamento seguro')", "test.only('cancelamento seguro', () => {})", "test.failing('cancelamento seguro', () => {})", "describe('cancelamento seguro', () => {})"]) {
  assert.equal(coberturaDosRequisitos(p,{textoDosTestes:linha}).semProva.length,1,linha)
 }
 assert.equal(coberturaDosRequisitos(p,{textoDosTestes:"test('cancelamento seguro', () => {})"}).semProva.length,0)
})
