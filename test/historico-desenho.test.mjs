import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recomendarModo } from '../motor-core/lib/modo-de-trabalho.mjs'
import { linhasDeAchadoDoDesenho, separarAchadosDoDesenho } from '../motor-core/lib/desenhar.mjs'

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
