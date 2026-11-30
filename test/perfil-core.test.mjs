import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { detectarPerfil, criteriosDoPerfil, tetoDeArquivosDaEntrega } from '../motor-core/lib/perfil.mjs'
import { criteriosDoCodefox } from '../motor-core/lib/esqueleto.mjs'
import { contratoParaOsArquivos } from '../motor-core/lib/contrato-do-repo.mjs'

test('perfil detecta comando de teste declarado pelo repositório', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-perfil-')); writeFileSync(join(d,'package.json'),JSON.stringify({scripts:{test:'node --test'}}))
 const p=detectarPerfil(d); assert.equal(p.perfil.id,'node'); const c=criteriosDoPerfil(d,p.perfil).criterios
 assert.ok(c.some(x=>x.id==='test' && x.comando.binario==='npm' && x.obrigatorio))
})

test('contrato local injeta apenas seção que corresponde ao diff', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-contrato-')); mkdirSync(join(d,'.motor')); mkdirSync(join(d,'docs'))
 writeFileSync(join(d,'docs','regras.md'),'## Código\nValidar entrada.\n\n## Dados\nNão apagar dados.\n')
 writeFileSync(join(d,'.motor','contrato.json'),JSON.stringify({regras:[{id:'codigo',quando:'^src/',arquivo:'docs/regras.md',secoes:['^Código']},{id:'dados',quando:'^db/',arquivo:'docs/regras.md',secoes:['^Dados']}]}))
 const r=contratoParaOsArquivos(d,['src/app.js']); assert.match(r.texto,/Validar entrada/); assert.doesNotMatch(r.texto,/Não apagar dados/); assert.equal(r.truncado,false)
})

test('contrato genérico inclui AGENTS.md integral quando não há configuração instalada', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-'))
 try {
  writeFileSync(join(d,'AGENTS.md'),'Orientação inicial sem título.\n\n## Testes\nExecute os testes.\n')
  const r=contratoParaOsArquivos(d,['src/a.js'])
  assert.match(r.texto,/Orientação inicial sem título/); assert.match(r.texto,/Execute os testes/); assert.ok(r.citadas.some(x=>x.includes('AGENTS.md')))
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('contrato genérico não segue AGENTS.md apontando para fora do repositório', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-')), outro=mkdtempSync(join(tmpdir(),'hii-agents-externo-'))
 try {
  writeFileSync(join(outro,'instrucoes.md'),'Conteúdo de outro repositório')
  symlinkSync(join(outro,'instrucoes.md'),join(d,'AGENTS.md'))
  assert.throws(()=>contratoParaOsArquivos(d,['src/a.js']),/fora do repositório/)
 } finally { rmSync(d,{recursive:true,force:true}); rmSync(outro,{recursive:true,force:true}) }
})

test('instruções do Codex respeitam diretórios afetados e prioridade de override', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-niveis-'))
 try {
  mkdirSync(join(d,'src','api'),{recursive:true}); mkdirSync(join(d,'outro'))
  writeFileSync(join(d,'AGENTS.md'),'RAIZ NORMAL')
  writeFileSync(join(d,'AGENTS.override.md'),'RAIZ OVERRIDE')
  writeFileSync(join(d,'src','AGENTS.md'),'REGRA SRC')
  writeFileSync(join(d,'src','api','AGENTS.md'),'API NORMAL')
  writeFileSync(join(d,'src','api','AGENTS.override.md'),'API OVERRIDE')
  writeFileSync(join(d,'outro','AGENTS.md'),'NÃO INCLUIR')
  const r=contratoParaOsArquivos(d,['src/api/arquivo.js','src/segundo.js'])
  assert.match(r.texto,/RAIZ OVERRIDE/); assert.match(r.texto,/REGRA SRC/); assert.match(r.texto,/API OVERRIDE/)
  assert.doesNotMatch(r.texto,/RAIZ NORMAL|API NORMAL|NÃO INCLUIR/)
  assert.ok(r.texto.indexOf('RAIZ OVERRIDE') < r.texto.indexOf('REGRA SRC'))
  assert.ok(r.texto.indexOf('REGRA SRC') < r.texto.indexOf('API OVERRIDE'))
  assert.equal(r.citadas.filter(x=>x.includes('src/AGENTS.md')).length,1)
  assert.throws(()=>contratoParaOsArquivos(d,['../fora.js']),/inválido/)
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('ausência de instruções selecionadas é indicada explicitamente', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-ausentes-'))
 try {
  const r=contratoParaOsArquivos(d,['src/app.js'])
  assert.equal(r.texto,''); assert.match(r.avisos[0],/nenhuma instrução/)
 } finally { rmSync(d,{recursive:true,force:true}) }
})

test('instrução encontrada mas quebrada não é ignorada silenciosamente', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-agents-quebrado-'))
 try {
  symlinkSync(join(d,'inexistente'),join(d,'AGENTS.override.md'))
  writeFileSync(join(d,'AGENTS.md'),'não deve ser usado no lugar do override')
  assert.throws(()=>contratoParaOsArquivos(d,['src/app.js']),/instruções não disponíveis/)
 } finally { rmSync(d,{recursive:true,force:true}) }
})


test('contrato local sem herança não remove instruções AGENTS do Codex',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-agents-heranca-'))
 try {
  mkdirSync(join(d,'.motor'));mkdirSync(join(d,'src'));writeFileSync(join(d,'AGENTS.md'),'INSTRUÇÃO OBRIGATÓRIA')
  writeFileSync(join(d,'src','AGENTS.md'),'INSTRUÇÃO DO DIRETÓRIO')
  writeFileSync(join(d,'regra.md'),'## Código\nCONTRATO LOCAL')
  writeFileSync(join(d,'.motor','contrato.json'),JSON.stringify({herdar:false,regras:[{quando:'sempre',arquivo:'regra.md',secoes:['^Código']}]}))
  const r=contratoParaOsArquivos(d,['src/a.js'])
  assert.match(r.texto,/INSTRUÇÃO OBRIGATÓRIA/);assert.match(r.texto,/INSTRUÇÃO DO DIRETÓRIO/);assert.match(r.texto,/CONTRATO LOCAL/)
  assert.ok(r.texto.indexOf('INSTRUÇÃO OBRIGATÓRIA') < r.texto.indexOf('CONTRATO LOCAL'))
 } finally {rmSync(d,{recursive:true,force:true})}
})


test('instruções AGENTS que excedem o teto recusam payload incompleto',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-agents-teto-'))
 try {
  mkdirSync(join(d,'.motor'));mkdirSync(join(d,'src'));writeFileSync(join(d,'AGENTS.md'),'a'.repeat(700))
  writeFileSync(join(d,'src','AGENTS.md'),'regra do diretório')
  writeFileSync(join(d,'.motor','contrato.json'),JSON.stringify({herdar:false,tetoDeCaracteres:710,regras:[]}))
  assert.throws(()=>contratoParaOsArquivos(d,['src/a.js']),/instruções obrigatórias excedem.*AGENTS/)
 } finally {rmSync(d,{recursive:true,force:true})}
})

test('bloco que cabe exatamente no teto não é marcado como truncado',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-agents-exato-'))
 try {
  mkdirSync(join(d,'.motor'));writeFileSync(join(d,'AGENTS.md'),'1234567890')
  const tamanho='## AGENTS.md\n1234567890'.length
  writeFileSync(join(d,'.motor','contrato.json'),JSON.stringify({herdar:false,tetoDeCaracteres:tamanho,regras:[]}))
  const r=contratoParaOsArquivos(d,['a.js']);assert.equal(r.truncado,false);assert.match(r.texto,/1234567890/)
 } finally {rmSync(d,{recursive:true,force:true})}
})


test('perfil recusa áreas externas e symlinks para fora do repositório',()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-perfil-raiz-')),fora=mkdtempSync(join(tmpdir(),'hii-perfil-fora-'))
 try {
  writeFileSync(join(d,'package.json'),JSON.stringify({scripts:{test:'node --test'}}))
  writeFileSync(join(fora,'package.json'),JSON.stringify({scripts:{test:'não executar'}}))
  symlinkSync(fora,join(d,'externo'))
  const p=detectarPerfil(d).perfil
  for(const area of ['../fora',fora,'externo','externo/inexistente']) {
   assert.throws(()=>detectarPerfil(d,[area]),/área do perfil/)
   assert.throws(()=>criteriosDoPerfil(d,p,[area]),/área do perfil/)
  }
  const manual={id:'manual',criterios:{fonte:'comandos',comandos:[{id:'teste',binario:'node',argumentos:['-v'],diretorio:'../fora'}]}}
  assert.throws(()=>criteriosDoPerfil(d,manual),/área do perfil/)
  manual.criterios.comandos[0].diretorio='.';manual.criterios.comandos[0].preferir=['../fora/binario']
  assert.throws(()=>criteriosDoPerfil(d,manual),/área do perfil/)
  manual.criterios.comandos[0].preferir=['externo/binario'];assert.throws(()=>criteriosDoPerfil(d,manual),/área do perfil/)
 } finally {rmSync(d,{recursive:true,force:true});rmSync(fora,{recursive:true,force:true})}
})


test('perfil recusa configurações que apontam para fora do repositório', () => {
 const d=mkdtempSync(join(tmpdir(),'hii-perfil-config-')), repo=join(d,'repo'), fora=join(d,'fora'); mkdirSync(repo);mkdirSync(fora);
 try {
  writeFileSync(join(fora,'perfil.json'),JSON.stringify({id:'externo',criterios:{fonte:'manual'}}));
  mkdirSync(join(repo,'.motor'));symlinkSync(join(fora,'perfil.json'),join(repo,'.motor','perfil.json'));
  assert.throws(()=>detectarPerfil(repo),/fora do repositório/);assert.throws(()=>tetoDeArquivosDaEntrega(repo),/fora do repositório/);
  rmSync(join(repo,'.motor','perfil.json'));writeFileSync(join(fora,'package.json'),JSON.stringify({scripts:{test:'node --test'}}));
  symlinkSync(join(fora,'package.json'),join(repo,'package.json'));
  const {perfil}=detectarPerfil(repo);assert.throws(()=>criteriosDoPerfil(repo,perfil,[],['a.js']),/fora do repositório/);
  rmSync(join(repo,'package.json'));writeFileSync(join(fora,'codefox.yaml'),'tools:\n');symlinkSync(join(fora,'codefox.yaml'),join(repo,'.codefox.yaml'));
  const escolhido=detectarPerfil(repo).perfil;assert.throws(()=>criteriosDoPerfil(repo,escolhido,[],['a.js']),/fora do repositório/);assert.throws(()=>criteriosDoCodefox(repo),/fora do repositório/);
  rmSync(join(repo,'.codefox.yaml'));symlinkSync(join(fora,'inexistente'),join(repo,'.codefox.yaml'));assert.throws(()=>criteriosDoCodefox(repo),/link quebrado/);
  rmSync(join(repo,'.codefox.yaml'));symlinkSync(join(fora,'inexistente'),join(repo,'package.json'));
  assert.throws(()=>criteriosDoPerfil(repo,{criterios:{fonte:'npm-scripts'}},[],['a.js']));
 } finally {rmSync(d,{recursive:true,force:true})}
});
