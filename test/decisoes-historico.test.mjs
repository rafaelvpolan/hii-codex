import { test } from 'node:test'
import assert from 'node:assert/strict'
import { problemaDasDecisoesDoDono, conferirFontesDasDecisoes, formaDaFonte } from '../motor-core/lib/decisoes-do-dono.mjs'

const decisao=(fonte,data='2026-11-17')=>({texto:'Preservar o comportamento existente no plano.',fonte,data})

test('E-283: fontes devem ser citáveis e falas ausentes não viram conferidas',()=>{
 assert.equal(formaDaFonte('relato repassado'),null)
 assert.equal(formaDaFonte('fala: "preserve o comportamento existente"').tipo,'fala')
 assert.equal(formaDaFonte('docs/decisoes.md:Compatibilidade').tipo,'arquivo')
 const p={decisoesDoDono:[decisao('fala: "preserve o comportamento existente"')]}
 assert.equal(problemaDasDecisoesDoDono(p),null)
 assert.deepEqual(conferirFontesDasDecisoes(p,{falas:null}).naoConferidas,[{indice:0}])
 assert.equal(conferirFontesDasDecisoes(p,{falas:['preserve o comportamento existente']}).conferidas,1)
 assert.equal(conferirFontesDasDecisoes(p,{falas:['outra mensagem diferente']}).recusadas.length,1)
})

test('fonte Markdown exige seção no título, não só menção no corpo',()=>{
 const p={decisoesDoDono:[decisao('docs/decisoes.md:Compatibilidade')]}
 const fonte=texto=>conferirFontesDasDecisoes(p,{lerArquivo:()=>texto})
 assert.equal(fonte('# Documento\n\n## Compatibilidade\nPreserve os contratos.').conferidas,1)
 assert.equal(fonte('# Documento\n\nO tema compatibilidade foi discutido.').recusadas.length,1)
 assert.equal(fonte('# Documento\n\n```md\n## Compatibilidade\n```').recusadas.length,1)
 assert.equal(fonte('Compatibilidade\n===============\nConteúdo.').conferidas,1)
})

test('data da decisão precisa existir no calendário',()=>{
 assert.equal(problemaDasDecisoesDoDono({decisoesDoDono:[decisao('docs/decisoes.md:Secao','2026-02-28')]}),null)
 assert.match(problemaDasDecisoesDoDono({decisoesDoDono:[decisao('docs/decisoes.md:Secao','2026-02-30')]}).campo,/data/)
 assert.equal(problemaDasDecisoesDoDono({decisoesDoDono:[decisao('docs/decisoes.md:Secao','2024-02-29')]}),null)
 assert.match(problemaDasDecisoesDoDono({decisoesDoDono:[decisao('docs/decisoes.md:Secao','2025-02-29')]}).campo,/data/)
})
