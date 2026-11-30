import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, mkdirSync, symlinkSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { despacharEspecialista, promptDoEspecialista, avisoDoNodeModulesFora, nodeModulesForaDaArvore } from '../motor-core/lib/harness.mjs'

test('harness encaminha especialista ao Codex e registra a resposta', async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-harness-')), bin=join(d,'fake'), args=join(d,'args'), entrada=join(d,'entrada')
 writeFileSync(bin,`#!/bin/sh\nprintf '%s\\n' "$@" > '${args}'\ncat > '${entrada}'\nprintf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"pronto"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"cache_write_input_tokens":0,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const anterior=process.env.HII_CODEX_BIN; process.env.HII_CODEX_BIN=bin
 try {
  const r=await despacharEspecialista({raiz:d,dirLog:d,spec:{id:'s',escopo:'read-only',perfil:{effort:'low'}},modelo:'gpt-6.1-sol',prompt:'teste'})
  assert.equal(r.ok,true); assert.equal(r.texto,'pronto'); assert.equal(r.usage.output_tokens,1)
  assert.match(readFileSync(args,'utf8'),/model_reasoning_effort="low"/)
  const promptEnviado=readFileSync(entrada,'utf8'); assert.match(promptEnviado,/<politica-de-banco>/); assert.match(promptEnviado,/banco compartilhado/i); assert.match(promptEnviado,/Não tente contornar/)
 } finally { if(anterior===undefined) delete process.env.HII_CODEX_BIN; else process.env.HII_CODEX_BIN=anterior }
})


test('prompt usa sintaxe de skills Codex e não promete isolamento inexistente',()=>{
 const prompt=promptDoEspecialista({spec:{nome:'A',area:'codigo',instrucao:'implemente',escopo:'escreve',skills:['teste']},objetivo:'corrigir',microtask:{id:'m',titulo:'ajuste',instrucao:'faça',arquivos:['a.js']},criterios:[]})
 assert.match(prompt,/\$teste/); assert.doesNotMatch(prompt,/rode \/teste/)
})

test('E-245: sugestão para symlink usa caminhos literais, inclusive nomes de shell',t=>{
 const raiz=mkdtempSync(join(tmpdir(),'hii-harness-shell-'));t.after(()=>rmSync(raiz,{recursive:true,force:true}))
 const pacote="pacote'$(touch PWN)";const externo=join(raiz,'externo');const bin=join(raiz,'bin')
 mkdirSync(externo);mkdirSync(bin);mkdirSync(join(raiz,pacote));symlinkSync(externo,join(raiz,pacote,'node_modules'))
 writeFileSync(join(bin,'npm'),'#!/bin/sh\nprintf ok > teste-instalacao\n');chmodSync(join(bin,'npm'),0o755)
 const n=nodeModulesForaDaArvore(raiz)[0]
 // Um alvo externo é necessário para o diagnóstico; o link fica no diretório temporário.
 assert.equal(n,undefined)
 const outra=mkdtempSync(join(tmpdir(),'hii-harness-outro-'));t.after(()=>rmSync(outra,{recursive:true,force:true}))
 rmSync(join(raiz,pacote,'node_modules'));symlinkSync(outra,join(raiz,pacote,'node_modules'))
 const achado=nodeModulesForaDaArvore(raiz)[0];const aviso=avisoDoNodeModulesFora(achado,raiz);assert.doesNotMatch(aviso,/--restricted/);const comando=aviso.split('Para quem escreve ler: ')[1]
 execFileSync('sh',['-c',comando],{cwd:raiz,env:{PATH:bin+':/usr/bin:/bin'}})
 assert.equal(existsSync(join(raiz,'PWN')),false);assert.equal(existsSync(join(raiz,pacote,'teste-instalacao')),true);assert.equal(existsSync(join(raiz,pacote,'node_modules')),false)
 assert.throws(()=>avisoDoNodeModulesFora({link:'../node_modules',alvo:outra},raiz),/invalido/)
 symlinkSync(outra,join(raiz,'atalho'));symlinkSync(externo,join(outra,'node_modules'))
 assert.throws(()=>avisoDoNodeModulesFora({link:'atalho/node_modules',alvo:externo},raiz),/nao corresponde/)
})


test('prompt preserva avisos da base estruturada e recusa formato inválido',()=>{
 const p={spec:{nome:'A',area:'codigo',instrucao:'implemente',escopo:'escreve'},objetivo:'corrigir',microtask:{id:'m',titulo:'ajuste',instrucao:'faça',arquivos:['a.js']},criterios:[]}
 const r=promptDoEspecialista({...p,base:{texto:'regras conhecidas',avisos:['regras incompletas']}})
 assert.match(r,/regras conhecidas/);assert.match(r,/AVISOS DA BASE: regras incompletas/);assert.doesNotMatch(r,/\[object Object\]/)
 assert.throws(()=>promptDoEspecialista({...p,base:{texto:'x',avisos:'inválido'}}),/base do especialista inválida/)
})
