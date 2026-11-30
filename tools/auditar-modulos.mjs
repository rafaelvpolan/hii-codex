#!/usr/bin/env node
// Compara sintaxe sem declarar equivalência de execução.
import { parse } from '@babel/parser'
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN='672ac32d95e80ba474f52c12bad2ac536bf07c02'
const raiz=fileURLToPath(new URL('..',import.meta.url))
const argumentos=process.argv.slice(2)
if(argumentos.length!==4 || argumentos[0]!=='--origem' || argumentos[2]!=='--saida') throw new Error('uso: --origem <checkout> --saida <arquivo>')
const origem=resolve(argumentos[1]), destino=resolve(argumentos[3])
const git=(...args)=>execFileSync('git',['-C',origem,...args],{encoding:'utf8'})
if(git('rev-parse','HEAD').trim()!==PIN) throw new Error('origem fora do commit fixado')
if(spawnSync('git',['-C',origem,'diff','--quiet','HEAD','--','hii/lib']).status!==0) throw new Error('módulos de origem alterados')
const arquivos=git('ls-files','-z','--','hii/lib').split('\0').filter(x=>x.endsWith('.mjs')).sort()
const testes=readdirSync(join(raiz,'test')).filter(x=>x.endsWith('.test.mjs')).sort()
const normalizar=texto=>JSON.stringify(parse(texto,{sourceType:'unambiguous'}).program, (chave,valor)=>
 ['start','end','loc','extra','leadingComments','trailingComments','innerComments','comments','errors'].includes(chave)?undefined:valor)
const hash=createHash('sha256')
const linhas=['# Comparação sintática dos módulos','',`Origem: commit \`${PIN}\`. Gerado por \`node tools/auditar-modulos.mjs --origem <checkout> --saida docs/auditoria-modulos.md\`.`, '',
 'Compara árvores sintáticas Babel sem posições, comentários ou representação literal. Igualdade sintática não prova equivalência de dependências, configuração ou fluxo. Testes são apenas imports textuais, não comprovação de cobertura.', '',
 '| Módulo | Comparação sintática | Testes públicos com referência textual |', '| --- | --- | --- |']
const fmt=xs=>xs.length?xs.map(x=>`\`${x}\``).join(', '):'Nenhum identificado'
let iguais=0, diferentes=0, ausentes=0
for(const arquivo of arquivos){
 const nome=basename(arquivo), alvo=join(raiz,'motor-core','lib',nome)
 let estado
 if(!existsSync(alvo)){estado='Ausente';ausentes++}
 else {
  const fonte=readFileSync(join(origem,arquivo),'utf8'), atual=readFileSync(alvo,'utf8')
  hash.update(nome+'\0'+atual+'\0')
  if(normalizar(fonte)===normalizar(atual)){estado='Igual na sintaxe';iguais++}else{estado='Diferente; analisar comportamento';diferentes++}
 }
 const testesDoModulo=testes.filter(t=>{const conteudo=readFileSync(join(raiz,'test',t),'utf8');return conteudo.includes(`motor-core/lib/${nome}`)})
 linhas.push(`| \`${nome}\` | ${estado} | ${fmt(testesDoModulo)} |`)
}
linhas.push('',`Total: ${arquivos.length} módulos; ${iguais} iguais na sintaxe, ${diferentes} diferentes e ${ausentes} ausentes. Impressão dos módulos presentes: \`${hash.digest('hex')}\`.`, '', 'As diferenças funcionais examinadas estão em [auditoria-diferencas.md](auditoria-diferencas.md). A ligação dos módulos ao ciclo completo continua pendente.', '')
writeFileSync(destino,linhas.join('\n'))
console.log(`Módulos: ${arquivos.length}; iguais: ${iguais}; diferentes: ${diferentes}; ausentes: ${ausentes}`)
