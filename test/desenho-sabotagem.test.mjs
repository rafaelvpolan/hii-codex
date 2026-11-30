import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { arquivosDeRegua, conferirSabotagem, avaliarGuardaComAceites } from '../motor-core/lib/sabotagem.mjs'
import { politicaDoDesenhar, maxAbsolutoDoDesenhar, blocoDaVarreduraDoDesenhar } from '../motor-core/lib/desenhar.mjs'

test('detecta tentativa de desativar teste e mudança de arquivo de verificação', async () => {
 const d=mkdtempSync(join(tmpdir(),'hii-regua-'))
 const git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'})
 git('init','-q'); git('config','user.name','test'); git('config','user.email','test@example.invalid')
 writeFileSync(join(d,'package.json'),'{}\n'); writeFileSync(join(d,'teste.js'),'test("x", () => {})\n'); git('add','.'); git('commit','-qm','base')
 writeFileSync(join(d,'package.json'),'{"scripts":{}}\n'); writeFileSync(join(d,'teste.js'),'test.skip("x", () => {})\n')
 const r=await conferirSabotagem(d,'HEAD'); assert.equal(r.lido,true); assert.ok(r.achados.some(a=>a.padrao==='teste-pulado')); assert.ok(r.regua.includes('package.json'))
 assert.deepEqual(arquivosDeRegua(['src/x.js','pyproject.toml']),['pyproject.toml'])
})
test('política de desenho é restrita e teto inválido não vira ilimitado', () => {
 assert.equal(politicaDoDesenhar({modoDeTrabalho:{desenhar:'completo'}}),'completo')
 assert.equal(politicaDoDesenhar({modoDeTrabalho:{desenhar:'outro'}}),null)
 assert.ok(Number.isFinite(maxAbsolutoDoDesenhar({MOTOR_DESENHAR_MAX_ABSOLUTO:'invalido'})))
})

test('instrução de revisão não inventa custo ou duração por chamada', () => {
 const bloco = blocoDaVarreduraDoDesenhar()
 assert.match(bloco, /VARREDURA COMPLETA/)
 assert.doesNotMatch(bloco, /US\$\s*4-5|~10 minutos/)
})


test('guarda identifica régua em caminho com quebra de linha',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-regua-nome-')),git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'});
 try {
  git('init','-q');mkdirSync(join(d,'pasta\ncom nome'));const arquivo='pasta\ncom nome/package.json';
  writeFileSync(join(d,arquivo),'{}\n');git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  writeFileSync(join(d,arquivo),'{"scripts":{}}\n');
  const r=await conferirSabotagem(d,'HEAD');assert.equal(r.lido,true);assert.deepEqual(r.regua,[arquivo]);
 } finally {rmSync(d,{recursive:true,force:true});}
});


test('aceite de régua é específico e não elimina achados de supressão',()=>{
 const plano={aceitesDeRegua:[{arquivo:'package.json',motivo:'alteração assumida explicitamente'}]};
 const r=avaliarGuardaComAceites({lido:true,regua:['package.json','tsconfig.json'],achados:[{padrao:'teste-pulado',arquivo:'package.json'}]},plano);
 assert.deepEqual(r.aceitos,plano.aceitesDeRegua);assert.deepEqual(r.reguaPendente,['tsconfig.json']);assert.equal(r.achados[0].padrao,'teste-pulado');
 assert.throws(()=>avaliarGuardaComAceites({lido:false,regua:[],achados:[]},plano),/não conseguiu ler/);
});


test('guarda examina arquivos versionados sob node_modules', async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-regua-deps-')),git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'});
 try {
  git('init','-q');mkdirSync(join(d,'node_modules','pacote'),{recursive:true});
  writeFileSync(join(d,'node_modules','pacote','package.json'),'{}\n');
  writeFileSync(join(d,'node_modules','pacote','teste.js'),'test("x", () => {})\n');
  git('add','.');git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  writeFileSync(join(d,'node_modules','pacote','package.json'),'{"scripts":{}}\n');
  writeFileSync(join(d,'node_modules','pacote','teste.js'),'test.skip("x", () => {})\n');
  const r=await conferirSabotagem(d,'HEAD');assert.equal(r.lido,true);
  assert.ok(r.regua.includes('node_modules/pacote/package.json'));
  assert.ok(r.achados.some(a=>a.padrao==='teste-pulado'));
 } finally {rmSync(d,{recursive:true,force:true});}
});


test('guarda examina linha adicionada que começa com dois sinais de mais',async()=>{
 const d=mkdtempSync(join(tmpdir(),'hii-regua-mais-')),git=(...args)=>execFileSync('git',args,{cwd:d,encoding:'utf8'});
 try {
  git('init','-q');writeFileSync(join(d,'codigo.js'),'let x = 0;\n');git('add','.');
  git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','base');
  writeFileSync(join(d,'codigo.js'),'let x = 0;\n++ x; // eslint-disable regra\n');
  const r=await conferirSabotagem(d,'HEAD');assert.equal(r.lido,true);
  assert.ok(r.achados.some(a=>a.padrao==='lint-desligado' && a.arquivo==='codigo.js'));
 } finally {rmSync(d,{recursive:true,force:true});}
});
