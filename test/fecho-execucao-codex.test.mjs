import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {avaliarCoberturaDasFases} from '../motor-core/lib/fecho-execucao-codex.mjs';

test('fecho exige registros de microtasks, candidatas aplicáveis e prova do vermelho',()=>{
 const texto='análise', hash=createHash('sha256').update(texto).digest('hex');
 const plano={microtasks:[{id:'m1',dependeDe:[]}]}, estado={planoHash:'plano',checkpoint:{feitas:['m1'],tentativas:[{id:'t1',microtask:'m1',estado:'concluida',tipo:'leitura',planoHash:'plano',texto,textoHash:hash,fingerprint:'árvore'}]}};
 const diagnostico={fases:[{id:'desenhar',dispensa:null,candidatas:[{id:'m1',concluida:true}],vigencia:null}]};
 assert.equal(avaliarCoberturaDasFases({estado,plano,diagnostico})[0].tentativa,'t1');
 assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico:{fases:[{...diagnostico.fases[0],candidatas:[]}]}}),/sem microtask concluída/);
 assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico:{fases:[{...diagnostico.fases[0],vigencia:{estado:'indeterminada'}}]}}),/revalidação/);
 assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico:{fases:[{...diagnostico.fases[0],id:'provar'}]}}),/prova do vermelho/);
 const dispensada={fases:[{...diagnostico.fases[0],id:'blindar',dispensa:{fase:'blindar',motivo:'não se aplica'},candidatas:[]}]};
 assert.equal(avaliarCoberturaDasFases({estado,plano,diagnostico:dispensada})[0].candidata,null);
 estado.checkpoint.tentativas[0].texto='modificado';assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico}),/sem registro verificável/);
});


test('fecho de Provar seleciona candidata com prova vermelha entre várias concluídas',()=>{
 const texto='análise', hash=createHash('sha256').update(texto).digest('hex');
 const t=id=>({id:'t-'+id,microtask:id,estado:'concluida',tipo:'leitura',planoHash:'plano',texto,textoHash:hash,fingerprint:'árvore'});
 const plano={microtasks:[{id:'m1',dependeDe:[]},{id:'m2',dependeDe:[]}]};
 const estado={planoHash:'plano',checkpoint:{feitas:['m1','m2'],tentativas:[t('m1'),{...t('m2'),exigeVermelho:true,provaVermelho:{ok:true}}]},vermelho:[{microtask:'m2',planoHash:'plano'}]};
 const diagnostico={fases:[{id:'provar',dispensa:null,candidatas:[{id:'m1',concluida:true},{id:'m2',concluida:true}],vigencia:null}]};
 assert.equal(avaliarCoberturaDasFases({estado,plano,diagnostico})[0].candidata,'m2');
 estado.vermelho=[];assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico}),/prova do vermelho/);
});


test('fecho só usa candidata cuja reauditoria está na árvore atual',()=>{
 const texto='análise', hash=createHash('sha256').update(texto).digest('hex');
 const t=id=>({id:'t-'+id,microtask:id,estado:'concluida',tipo:'leitura',planoHash:'plano',texto,textoHash:hash,fingerprint:'árvore'});
 const plano={microtasks:[{id:'m1',dependeDe:[]},{id:'m2',dependeDe:[]}]};
 const estado={planoHash:'plano',checkpoint:{feitas:['m1','m2'],tentativas:[t('m1'),t('m2')]}};
 const diagnostico={fases:[{id:'blindar',dispensa:null,vigencia:{estado:'registro-na-arvore-atual'},candidatas:[
  {id:'m1',concluida:true,vigencia:{estado:'reauditoria-necessaria'}},
  {id:'m2',concluida:true,vigencia:{estado:'registro-na-arvore-atual'}}]}]};
 assert.equal(avaliarCoberturaDasFases({estado,plano,diagnostico})[0].candidata,'m2');
 diagnostico.fases[0].id='provar';Object.assign(estado.checkpoint.tentativas[0],{exigeVermelho:true,provaVermelho:{ok:true}});estado.vermelho=[{microtask:'m1',planoHash:'plano'}];
 assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico}),/prova do vermelho/);
 Object.assign(estado.checkpoint.tentativas[1],{exigeVermelho:true,provaVermelho:{ok:true}});estado.vermelho.push({microtask:'m2',planoHash:'plano'});
 assert.equal(avaliarCoberturaDasFases({estado,plano,diagnostico})[0].candidata,'m2');
 diagnostico.fases[0].candidatas[1].vigencia.estado='indeterminada';
 assert.throws(()=>avaliarCoberturaDasFases({estado,plano,diagnostico}),/candidata vigente/);
});
