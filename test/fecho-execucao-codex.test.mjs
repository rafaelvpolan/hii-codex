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
