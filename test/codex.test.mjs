import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { despacharCodex, tempoLimiteDoAgente, LIMITE_SAIDA_BYTES, LIMITE_ERRO_BYTES } from '../lib/codex.mjs'
const dir = () => mkdtempSync(join(tmpdir(), 'hii-test-'))
test('recusa escopo e limite que não consegue comprovar', async () => {
  assert.equal((await despacharCodex({spec:{escopo:'desconhecido'}})).ok, false)
  assert.match((await despacharCodex({spec:{escopo:'read-only'}, tetoUsd: 2})).motivo, /limite/)
  assert.match((await despacharCodex({spec:{escopo:'read-only'}, tetoUsd: '2'})).motivo, /limite/)
  assert.match((await despacharCodex({spec:{escopo:'read-only'}, tetoUsd: false})).motivo, /limite/)
})
test('coleta resposta e uso, sem inventar custo', async () => {
  const d = dir(), bin = join(d, 'fake')
  writeFileSync(bin, `#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"thread.started","thread_id":"s1"}' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":7,"output_tokens":2}}'\n`); chmodSync(bin, 0o755)
  const r = await despacharCodex({raiz:d, dirLog:d, spec:{id:'x',escopo:'read-only'}, prompt:'oi'}, {bin})
  assert.equal(r.ok, true); assert.equal(r.texto, 'OK'); assert.equal(r.usage.input_tokens, 7); assert.equal(r.custoUsd, null)
  assert.match(readFileSync(r.log, 'utf8'), /turn.completed/)
})
test('saída parcial não aprova', async () => {
  const d = dir(), bin = join(d, "fake"); writeFileSync(bin, `#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}'\n`); chmodSync(bin, 0o755)
  assert.equal((await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi'},{bin})).ok, false)
})

test('timeout termina processos no grupo antes de uma escrita tardia', async () => {
  const d = dir(), bin = join(d, 'fake'), marker = join(d, 'marker')
  writeFileSync(bin, `#!/bin/sh\n(sleep 1; printf x > '${marker}') >/dev/null 2>&1 &\nsleep 10\n`); chmodSync(bin, 0o755)
  const r = await despacharCodex({raiz:d, dirLog:d, spec:{id:'x',escopo:'read-only'}, prompt:'oi',timeoutMs:100},{bin})
  assert.equal(r.timeout, true); assert.equal(r.ok, false)
  await new Promise(resolve => setTimeout(resolve, 1300))
  assert.equal(existsSync(marker), false)
})

test('seleciona sandbox de escrita apenas para escopo escritor', async () => {
 const d = dir(), bin = join(d, 'fake'), args = join(d, 'args')
 writeFileSync(bin, `#!/bin/sh\nprintf '%s\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin, 0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',modelo:'modelo-teste'},{bin})
 assert.equal(r.ok,true); assert.match(readFileSync(args,'utf8'), /--sandbox\nworkspace-write/); assert.match(readFileSync(args,'utf8'), /--model\nmodelo-teste/); assert.equal(r.modeloSolicitado,'modelo-teste')
})

test('sob node --test nunca invoca Codex real implicitamente', async () => {
 const d=dir(); const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi'})
 assert.equal(r.ok,false); assert.match(r.motivo,/binário Codex falso/)
})

test('aplica perfil da arena somente ao workspace correspondente', async () => {
 const d=dir(), bin=join(d,'fake'), args=join(d,'args')
 writeFileSync(bin, `#!/bin/sh\nprintf '%s\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',perfilArena:{workspace:d}},{bin})
 assert.equal(r.ok,true); assert.match(readFileSync(args,'utf8'),/default_permissions="arena"/); assert.doesNotMatch(readFileSync(args,'utf8'),/--sandbox/)
 const outro=dir(); const x=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi',perfilArena:{workspace:outro}},{bin}); assert.equal(x.ok,false); assert.match(x.motivo,/não corresponde/)
})

test('propaga erro do provedor sem gravar segredo em log', async () => {
 const d=dir(),bin=join(d,'fake'),segredo='segredo-teste-123'
 const ev=JSON.stringify({type:'error',message:`Invalid schema: ${segredo}`,api_key:segredo})
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '${ev}'\nexit 1\n`); chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'erro',escopo:'read-only'},prompt:'oi'},{bin,env:{...process.env,HII_TEST_SECRET:segredo}})
 assert.equal(r.ok,false); assert.match(r.motivo,/Invalid schema/); assert.doesNotMatch(r.motivo,new RegExp(segredo))
 const log=readFileSync(r.log,'utf8'); assert.doesNotMatch(log,new RegExp(segredo)); assert.doesNotThrow(()=>JSON.parse(log.trim()))
})

test('despachos com mesmo rótulo preservam logs separados e privados', async () => {
 const d=dir(), bin=join(d,'fake')
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const req={raiz:d,dirLog:d,spec:{id:'mesmo',escopo:'read-only'},prompt:'oi'}, a=await despacharCodex(req,{bin}), b=await despacharCodex(req,{bin})
 assert.equal(a.ok,true); assert.equal(b.ok,true); assert.notEqual(a.log,b.log); assert.equal(statSync(a.log).mode & 0o777,0o600); assert.match(readFileSync(a.log,'utf8'),/turn.completed/)
})
test('não declara sucesso se não consegue gravar o log', async () => {
 const d=dir(),bin=join(d,'fake'); writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed"}'\n`); chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},rotulo:'x'.repeat(400),prompt:'oi'},{bin})
 assert.equal(r.ok,false); assert.match(r.motivo,/falha ao gravar log/)
})


test('aplica nível de raciocínio do perfil e recusa valores inválidos', async () => {
 const d=dir(),bin=join(d,'fake'),args=join(d,'args')
 writeFileSync(bin, `#!/bin/sh\nprintf '%s\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const req={raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only',perfil:{effort:'high'}},prompt:'oi'}
 const r=await despacharCodex(req,{bin}); assert.equal(r.ok,true); assert.equal(r.effortSolicitado,'high'); assert.match(readFileSync(args,'utf8'),/model_reasoning_effort="high"/)
 const invalido=await despacharCodex({...req,effort:'high\nextra=1'},{bin}); assert.equal(invalido.ok,false); assert.match(invalido.motivo,/raciocínio inválido/)
})


test('soma uso de todas as voltas e não estima turno sem métricas', async () => {
 const d=dir(),bin=join(d,'fake')
 const events=[{type:'item.completed',item:{type:'agent_message',text:'ok'}},{type:'turn.completed',usage:{input_tokens:10,cached_input_tokens:2,cache_write_input_tokens:0,output_tokens:1}},{type:'turn.completed',usage:{input_tokens:20,cached_input_tokens:3,cache_write_input_tokens:0,output_tokens:2}}]
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '${events.map(JSON.stringify).join("' '")}'\n`); chmodSync(bin,0o755)
 const req={raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},modelo:'gpt-6.1-sol',prompt:'oi'}
 const r=await despacharCodex(req,{bin}); assert.equal(r.turnos,2); assert.equal(r.usage.input_tokens,30); assert.equal(r.usage.cached_input_tokens,5); assert.equal(r.usage.output_tokens,3)
 events[2]={type:'turn.completed'}
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '${events.map(JSON.stringify).join("' '")}'\n`); chmodSync(bin,0o755)
 const incompleto=await despacharCodex(req,{bin}); assert.equal(incompleto.usage,null); assert.equal(incompleto.custoEquivalenteApi,null)
})


test('Codex contido encerra descendente que abre sessão própria', {skip:process.platform!=='linux'}, async t=>{
 const probe=spawnSync('bwrap',['--unshare-pid','--die-with-parent','--bind','/','/','--proc','/proc','--','/bin/true'],{encoding:'utf8'})
 if(probe.status!==0) return t.skip('namespace de PID indisponível neste ambiente')
 const d=dir(),bin=join(d,'fake'),marker=join(d,'atrasado')
 writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nsetsid /bin/sh -c "sleep 1; printf x > '${marker}'" >/dev/null 2>&1 &\nprintf '%s\n' '{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`);chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi',conterDescendentes:true},{bin})
 assert.equal(r.ok,true); await new Promise(resolve=>setTimeout(resolve,1300)); assert.equal(existsSync(marker),false)
})


test('Codex não contorna contenção se Bubblewrap não estiver disponível', {skip:process.platform!=='linux'}, async()=>{
 const d=dir(),bin=join(d,'fake')
 writeFileSync(bin,'#!/bin/sh\nexit 0\n');chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi',conterDescendentes:true},{bin,env:{...process.env,PATH:'/nao-existe'}})
 assert.equal(r.ok,false);assert.match(r.motivo,/ENOENT/)
})

test('respeita modelo do perfil e não passa marcador interno como modelo', async () => {
 const d=dir(), bin=join(d,'fake'), args=join(d,'args')
 writeFileSync(bin,`#!/bin/sh\nprintf '%s\\n' "$@" > '${args}'\ncat >/dev/null\nprintf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"cache_write_input_tokens":0,"output_tokens":1}}'\n`); chmodSync(bin,0o755)
 const spec={id:'x',escopo:'read-only',perfil:{modelo:'gpt-6.1-sol'}}
 const req={raiz:d,dirLog:d,spec,prompt:'oi'}
 const ambiente={...process.env}; delete ambiente.HII_CODEX_MODEL
 const perfil=await despacharCodex(req,{bin,env:ambiente})
 assert.equal(perfil.modeloSolicitado,'gpt-6.1-sol'); assert.match(readFileSync(args,'utf8'),/--model\ngpt-6\.1-sol/)
 const padrao=await despacharCodex({...req,spec:{...spec,perfil:{modelo:'padrao-cli-codex'}}},{bin,env:ambiente})
 assert.equal(padrao.modeloSolicitado,null); assert.doesNotMatch(readFileSync(args,'utf8'),/--model/)
 const escolhido=await despacharCodex({...req,modelo:'gpt-6.2-sol'},{bin,env:ambiente})
 assert.equal(escolhido.modeloSolicitado,'gpt-6.2-sol')
})


test('E-229: pedido grande chega inteiro por stdin, sem entrar nos argumentos', async () => {
 const d=dir(), bin=join(d,'fake'), arquivo=join(d,'captura.json')
 writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs'),crypto=require('node:crypto');let b=[];process.stdin.on('data',x=>b.push(x));process.stdin.on('end',()=>{const v=Buffer.concat(b);fs.writeFileSync(process.env.HII_CAPTURE,JSON.stringify({args:process.argv.slice(2),size:v.length,hash:crypto.createHash('sha256').update(v).digest('hex')}));console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'ok'}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:1,output_tokens:1}}));});\n`);chmodSync(bin,0o755)
 const prompt='pedido-á-'.repeat(100000)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'grande',escopo:'read-only'},prompt},{bin,env:{...process.env,HII_CAPTURE:arquivo}})
 assert.equal(r.ok,true,r.motivo)
 const captura=JSON.parse(readFileSync(arquivo,'utf8'))
 assert.equal(captura.size,Buffer.byteLength(prompt));assert.equal(captura.hash,createHash('sha256').update(prompt).digest('hex'))
 assert.equal(captura.args.at(-1),'-');assert.ok(captura.args.every(x=>!x.includes('pedido-á-')))
})

test('E-229: processo que encerra a entrada não aprova pedido incompleto', async () => {
 const d=dir(),bin=join(d,'fake')
 writeFileSync(bin,`#!/bin/sh\nprintf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`);chmodSync(bin,0o755)
 const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'interrompido',escopo:'read-only'},prompt:'x'.repeat(4000000)},{bin})
 assert.equal(r.ok,false);assert.match(r.motivo,/prompt|entrada/)
})


test('E-132: timeout acompanha esforço e recusa valores inválidos',async()=>{
 assert.equal(tempoLimiteDoAgente('medium',{}),900000);assert.equal(tempoLimiteDoAgente('high',{}),2250000)
 assert.equal(tempoLimiteDoAgente('xhigh',{}),2700000);assert.equal(tempoLimiteDoAgente('high',{MOTOR_AGENTE_TIMEOUT_MS:'1200'}),1200)
 assert.equal(tempoLimiteDoAgente('high',{MOTOR_AGENTE_TIMEOUT_MS:'1200'},500),500)
 for(const x of ['abc',0,-1,Infinity,2147483648]) assert.throws(()=>tempoLimiteDoAgente('high',{},x),/inválido/)
 const d=dir();const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'teste',timeoutMs:0},{bin:'/usr/bin/false'})
 assert.equal(r.ok,false);assert.match(r.motivo,/tempo limite/)
})


test('despacho não aceita resposta vazia ou que não seja texto', async () => {
 const d=dir(),bin=join(d,'fake');
 for (const texto of ['', '  \n ', {}, 123]) {
  const evento=JSON.stringify({type:'item.completed',item:{type:'agent_message',text:texto}});
  writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '${evento}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`);chmodSync(bin,0o755);
  const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'x',escopo:'escreve'},prompt:'oi'},{bin});assert.equal(r.ok,false);
 }
});


test('saída excessiva interrompe despacho e não declara uso completo', async () => {
 const d=dir(),bin=join(d,'fake')
 for(const [canal,limite] of [[1,LIMITE_SAIDA_BYTES],[2,LIMITE_ERRO_BYTES]]) {
  writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('node:fs');process.stdin.resume();process.stdin.on('end',()=>{console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'ok'}}));console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:1,output_tokens:1}}));process[${canal}===1?'stdout':'stderr'].write(Buffer.alloc(${limite}+65536,120));setInterval(()=>{},1000)})\n`);chmodSync(bin,0o755)
  const r=await despacharCodex({raiz:d,dirLog:d,spec:{id:'excesso',escopo:'read-only'},prompt:'oi',timeoutMs:10000},{bin})
  assert.equal(r.ok,false);assert.match(r.motivo,/excedeu o limite/);assert.equal(r.usage,null);assert.equal(r.timeout,false)
  assert.ok(statSync(r.log).size <= LIMITE_SAIDA_BYTES + 1000)
  assert.match(readFileSync(r.log,'utf8'),/hii\.output_limit/)
 }
})


test('evento JSON que não é objeto tipado reprova sem derrubar o adaptador',async()=>{
 const d=dir(),bin=join(d,'fake'),req={raiz:d,dirLog:d,spec:{id:'x',escopo:'read-only'},prompt:'oi'};
 for (const invalido of ['null','[]','42','{}','"texto"']) {
  writeFileSync(bin,`#!/bin/sh\ncat >/dev/null\nprintf '%s\n' '${invalido}' '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}' '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'\n`);chmodSync(bin,0o755);
  const r=await despacharCodex(req,{bin});assert.equal(r.ok,false,invalido);assert.match(r.motivo,/inválida/);
 }
});
