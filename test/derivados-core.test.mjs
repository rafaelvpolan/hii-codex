import { test } from 'node:test'
import assert from 'node:assert/strict'
import { documentoDeDerivados, conferirDerivados, toolsSemCobertura } from '../motor-core/lib/derivados.mjs'
test('detecta ausência ou enfraquecimento de critério obrigatório',()=>{
 const criterio={id:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}
 const doc=documentoDeDerivados([criterio],['src'])
 assert.equal(conferirDerivados(doc,{criterios:[]}).faltando.length,1)
 assert.equal(conferirDerivados(doc,{criterios:[{...criterio,obrigatorio:false}]}).trocados.length,1)
 assert.equal(conferirDerivados(doc,{criterios:[criterio]}).trocados.length,0)
})


test('não aprova quando a referência dos critérios está ausente',()=>{
 const r=conferirDerivados(null,{criterios:[]}); assert.equal(r.faltando[0].id,'referencia-de-criterios-ausente')
})


test('escopo não admite flags extras ou arquivos fora do plano',()=>{
 const original={id:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}
 const doc=documentoDeDerivados([original],['src'])
 const plano=args=>({criterios:[{...original,comando:{...original.comando,argumentos:args}}]})
 assert.equal(conferirDerivados(doc,plano(['src/a.js']),{previstos:['src/a.js']}).escopados.length,1)
 assert.equal(conferirDerivados(doc,plano(['--no-ignore','src/a.js']),{previstos:['src/a.js']}).trocados.length,1)
 assert.equal(conferirDerivados(doc,plano(['src/b.js']),{previstos:['src/a.js']}).trocados.length,1)
})


test('dispensa explícita fica registrada e não encobre outro critério',()=>{
 const criterios=['lint','teste'].map(id=>({id,obrigatorio:true,comando:{binario:id,argumentos:[],diretorio:'.'}}))
 const doc=documentoDeDerivados(criterios,['src'])
 const r=conferirDerivados(doc,{criterios:[{...criterios[0],obrigatorio:false,substituiu:'verificação dispensada por decisão registrada'}]})
 assert.equal(r.substituidos.length,1); assert.equal(r.substituidos[0].id,'lint'); assert.equal(r.substituidos[0].obrigatorio,false)
 assert.deepEqual(r.faltando.map(x=>x.id),['teste'])
})

test('E-282: binário com mesmo nome em outro caminho não equivale ao critério',()=>{
 const original={id:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}
 const doc=documentoDeDerivados([original],['src'])
 const plano={criterios:[{...original,comando:{...original.comando,binario:'falso/eslint',argumentos:['src/a.js']}}]}
 const r=conferirDerivados(doc,plano,{previstos:['src/a.js']})
 assert.equal(r.escopados.length,0);assert.equal(r.trocados.length,1)
})

test('E-282: critério escopado não omite arquivo previsto que deveria verificar',()=>{
 const original={id:'lint',obrigatorio:true,comando:{binario:'eslint',argumentos:['src'],diretorio:'.'}}
 const doc=documentoDeDerivados([original],['src']),previstos=['src/a.js','src/b.js']
 const plano=args=>({criterios:[{...original,comando:{...original.comando,argumentos:args}}]})
 assert.equal(conferirDerivados(doc,plano(['src/a.js']),{previstos}).trocados.length,1)
 assert.equal(conferirDerivados(doc,plano(previstos),{previstos}).escopados.length,1)
})

test('E-260: mesma ferramenta obrigatória sob outro id cobre sem enfraquecer o comando',()=>{
 const obrig={id:'teste',obrigatorio:true,comando:{binario:'./node_modules/.bin/jest',argumentos:['--config','jest.config.ts'],diretorio:'core'}}
 const alternativo={...obrig,id:'validacao',comando:{...obrig.comando,argumentos:[...obrig.comando.argumentos,'--silent']}}
 assert.deepEqual(toolsSemCobertura([obrig],[alternativo]),[])
 assert.deepEqual(toolsSemCobertura([obrig],[{...alternativo,obrigatorio:false}]),[obrig])
 assert.deepEqual(toolsSemCobertura([obrig],[{...alternativo,id:'teste',comando:{...obrig.comando,argumentos:['subset']}}]),[obrig])
 assert.deepEqual(toolsSemCobertura([obrig],[{...alternativo,id:'teste',obrigatorio:false,substituiu:'dispensa registrada'}]),[])
 const propria={...obrig,comando:{...obrig.comando,binario:'./verificador'}}
 assert.deepEqual(toolsSemCobertura([propria],[{...propria,comando:{...propria.comando,argumentos:[...propria.comando.argumentos,'--silent']}}]),[propria])
 assert.deepEqual(toolsSemCobertura([obrig],[{id:'teste',obrigatorio:true}]),[obrig])
 const posicional={...obrig,comando:{...obrig.comando,argumentos:[...obrig.comando.argumentos,'--','--silent']}}
 assert.deepEqual(toolsSemCobertura([obrig],[posicional]),[obrig])
})
