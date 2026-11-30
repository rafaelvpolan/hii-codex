import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recomendarModo } from '../motor-core/lib/modo-de-trabalho.mjs'
import { linhasDeAchadoDoDesenho, separarAchadosDoDesenho, linhaDeResolvido, blocoDaVarreduraDoDesenhar, contratoAssumido, recusaPorContratoAberto, avisoDoDesenharNoTeto } from '../motor-core/lib/desenhar.mjs'

test('E-268: risco alto declarado força gate e desenho completo', () => {
 const pedido={objetivo:'ajustar texto da tela atual',arquivos:['src/tela.js']}
 const alto=recomendarModo({...pedido,riscoDeclarado:'high'})
 assert.equal(alto.modo,'gate'); assert.equal(alto.desenhar,'completo'); assert.equal(alto.risco,'alto')
 assert.ok(alto.motivos.includes('risco declarado high no plano'))
 assert.notEqual(recomendarModo({...pedido,riscoDeclarado:'low'}).desenhar,'completo')
})

test('E-266: achado preserva sublinhas e separa nota de correção', () => {
 const texto=['## Achados desta passada','- [c-costura] contrato incompleto.','  - **Causa:** identificador chega como texto.','  - **O que mudar:** converter identificador.','- [c-regressao-base] garantia perdida.','  - **Causa:** teste não cobre falha.','- conferi c-cache: nada a apontar','','## Notas','- [nota] melhorar nomes.','  - detalhe da nota',''].join('\n')
 const linhas=linhasDeAchadoDoDesenho(texto); assert.equal(linhas.length,2)
 assert.match(linhas[0],/Causa:.*identificador chega como texto.*O que mudar:.*converter identificador/)
 const {correcoes,notas}=separarAchadosDoDesenho(texto)
 assert.equal(correcoes.length,2); assert.equal(notas.length,1); assert.ok(correcoes.every(x=>!x.includes('detalhe da nota')))
})

test('E-267: continuação de parágrafo integra achado, mas lista vizinha não', () => {
 const texto='[c-concorrencia] corrida possível.\n- **Causa:** duas chamadas simultâneas.\n- **O que mudar:** usar trava.\n\nOutro texto.'
 assert.match(linhasDeAchadoDoDesenho(texto)[0],/Causa:.*duas chamadas simultâneas.*O que mudar:.*usar trava/)
 assert.equal(linhasDeAchadoDoDesenho('- [c-erro] um problema.\n- item vizinho')[0],'- [c-erro] um problema.')
 const resultado=separarAchadosDoDesenho(texto,[{achadosLinhas:['- [c-concorrencia] outro problema.']}])
 assert.equal(resultado.correcoes.length,1)
})

test('achado não é rebaixado a sugestão apenas por propor validação', () => {
 const texto='- [c-costura] contrato incompleto.\n  - **Causa:** campo chega vazio.\n  - **O que mudar:** validar campo.'
 const r=separarAchadosDoDesenho(texto)
 assert.equal(r.correcoes.length,1); assert.equal(r.notas.length,0)
})

test('E-262: resolvidos anteriores não são achados novos', () => {
 for (const linha of ['- **Resolvido:** [c-erro] detalhe', '- resolvidos — `[c-costura]` da passada 2', '* RESOLVIDA: [c-concorrencia] corrida']) assert.equal(linhaDeResolvido(linha),true,linha)
 for (const linha of ['- ainda nao resolvido: `[c-costura]` o plano omite requisito', '- `[c-costura]` nao foi resolvido: o plano omite requisito', '- [c-costura] o plano contradiz src/arquivo.js:10']) {
  assert.equal(linhaDeResolvido(linha),false,linha); assert.equal(linhasDeAchadoDoDesenho(linha).length,1,linha)
 }
})

test('E-265: reapontados continuam achados e conferências não viram correções novas', () => {
 const anteriores=['## Achados das passadas anteriores','- p1 [c-erro] correção anterior aplicada.','- p2 [c-costura] ainda aberto: o plano omite o passo 1 do pedido','- p1 [c-concorrencia] nao foi resolvido: a linha contradiz src/fila.js:22','## Varredura','- conferi [c-erro]: nada a apontar.']
 assert.deepEqual(separarAchadosDoDesenho(anteriores.join('\n')).correcoes,[anteriores[2],anteriores[3]])
 assert.deepEqual(separarAchadosDoDesenho('## Achados das passadas anteriores\n- resolvido: [c-costura] contrato corrigido.').correcoes,[])
 assert.equal(separarAchadosDoDesenho('**Veredito:** reprovado, [c-costura] o plano contradiz o consumidor.').correcoes.length,1)
 assert.match(blocoDaVarreduraDoDesenhar([{achadosLinhas:['[c-erro] defeito']}]),/FORMATO DA CONFERENCIA/)
 assert.doesNotMatch(blocoDaVarreduraDoDesenhar([]),/FORMATO DA CONFERENCIA/)
})

test('E-259: contrato assumido exige prova verificada e passada vigente',()=>{
 const projetistas=new Set(['arquiteto'])
 const agentes=Array.from({length:4},()=>({ok:true,projetista:true,especialista:'arquiteto',achadosDeCorrecao:['c-erro']}))
 const estado={agentes,contratoAssumido:{passada:4}}
 assert.equal(contratoAssumido(estado,projetistas),null)
 assert.match(recusaPorContratoAberto(estado,projetistas,'executor'),/ainda aponta achado/i)
 assert.match(avisoDoDesenharNoTeto(estado,projetistas,{reabertos:['desenhar'],revisao:2,hash:'abc',env:{}}).join(' '),/nao integra o registro verificavel/)
 estado.contratoAssumido.prova={verificada:true}
 assert.equal(contratoAssumido(estado,projetistas),estado.contratoAssumido)
 estado.contratoAssumido.passada=3
 assert.equal(contratoAssumido(estado,projetistas),null)
})
