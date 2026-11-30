import test from 'node:test'
import assert from 'node:assert/strict'
import { absolutoDeArquivo, caminhosForaDoWorktree, contarLinhas, linhasDoPlano } from '../motor-core/lib/contrato.mjs'

test('E-248: rotas HTTP não são arquivos externos e caminhos externos são avisados',()=>{
 const plano={microtasks:[{id:'docs',instrucao:'Documente /api/v2/heartbeat, /v1/health e /api/v2/report.csv'},{id:'codigo',instrucao:'Leia /tmp/projeto/config.json e ../outro/arquivo.ts'}]}
 assert.deepEqual(caminhosForaDoWorktree(plano),['codigo: /tmp/projeto/config.json, ../outro/arquivo.ts'])
 assert.equal(absolutoDeArquivo('/api/v2/heartbeat'),false)
 assert.equal(absolutoDeArquivo('/tmp/arquivo.json'),true)
})
test('E-248: contrato relativo com sufixo igual não oculta caminho externo',()=>{
 const plano={contratos:[{arquivos:['src/config.json']}],microtasks:[{id:'codigo',instrucao:'Leia /tmp/outro/src/config.json'}]}
 assert.deepEqual(caminhosForaDoWorktree(plano),['codigo: /tmp/outro/src/config.json'])
})
test('E-244: tabelas contam por entrada sem esconder o restante do plano',()=>{
 const plano={objetivo:'ajuste',corridas:[{},{}],garantias:[{}],contratos:[{campos:[{},{}]}],microtasks:[{id:'a',instrucao:'x'}]}
 const {corridas,garantias,contratos,...resto}=plano
 assert.equal(linhasDoPlano(plano),contarLinhas(JSON.stringify(resto,null,2))+2+1+1+2)
 assert.ok(linhasDoPlano({...plano,corridas:Array.from({length:600},()=>({}))})>500)
})
