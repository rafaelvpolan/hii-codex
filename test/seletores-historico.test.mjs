import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { decidirEspecs } from '../motor-core/lib/despacho.mjs'
import { gatilhoDeContrato, faltasDosContratos } from '../motor-core/lib/contratos.mjs'

const elenco=JSON.parse(readFileSync(new URL('../motor-core/config/especialistas.json',import.meta.url),'utf8'))
const selecionado=arquivo=>decidirEspecs({arquivos:[arquivo],incluirManuais:true,papel:'verificador'},{maxPorFase:5,especialistas:elenco.especialistas.filter(e=>e.id==='vital'),perfis:elenco.perfisDeExecucao??{}}).some(e=>e.id==='vital'&&e.arquivos.includes(arquivo))

test('E-207: nome parecido não dispara especialista de segurança',()=>{
 for(const f of ['src/ui/colorTokenStyles.test.ts','src/features/author/AuthorBadge.tsx','src/hooks/useSessionStorageState.ts','src/ui/designTokens.ts']) assert.equal(selecionado(f),false,f)
 for(const f of ['src/auth/login.service.ts','src/guards/AuthGuard.ts','src/hooks/useAuth.ts','src/services/token-store.ts','src/security/jwt.util.ts','src/crypto/encrypt.ts','apps/web/.env.production']) assert.equal(selecionado(f),true,f)
})

test('E-209: texto visual isolado não implica contrato, mas superfície de saída implica',()=>{
 const textos=['Estilizar o card de desempenho; a tela usa a classe de título.']
 const front=['src/features/p/styles/card.module.css','src/features/p/hooks/usePerformanceCard.ts','src/features/p/__tests__/card.test.ts']
 assert.equal(gatilhoDeContrato({raiz:'',textos,previstos:front}).ativo,false)
 assert.equal(gatilhoDeContrato({raiz:'',textos,previstos:[...front,'src/features/p/types/performance.types.ts']}).ativo,true)
 assert.equal(gatilhoDeContrato({raiz:'',textos,previstos:['api/perf/perf.controller.ts']}).ativo,true)
 assert.equal(gatilhoDeContrato({raiz:'',textos:['Estilizar o card; o contrato da resposta não muda: PerformanceResponse'],previstos:front}).ativo,true)
})

test('E-270: campo de entrada não é tratado como saída consumida',()=>{
 const base=mkdtempSync(join(tmpdir(),'hii-e270-'))
 const criar=(nome,comEntrada)=>{
  const d=join(base,nome);mkdirSync(d);const env={...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'}
  execFileSync('git',['init','-q'],{cwd:d,env})
  const arquivos={'core/package.json':'{}','front/package.json':'{}','front/src/useInput.ts':'export const f = (professionalId: string, customerId: string) => ({ professionalId, customerId })\n'}
  if(comEntrada) arquivos['core/src/report/query.dto.ts']="import { IsOptional } from 'class-validator'\nexport class QueryDto {\n @IsOptional()\n professionalId?: string\n @IsOptional()\n customerId?: string\n}\n"
  for(const [c,t] of Object.entries(arquivos)){mkdirSync(dirname(join(d,c)),{recursive:true});writeFileSync(join(d,c),t)}
  execFileSync('git',['add','.'],{cwd:d,env});return d
 }
 try {
  const textos=['O payload do job: { startDate, endDate, professionalId, customerId } do export do relatorio.']
  const op=raiz=>gatilhoDeContrato({raiz,textos,previstos:['core/src/report/']})
  assert.equal(op(criar('com',true)).porGrep,false)
  assert.equal(op(criar('sem',false)).porGrep,true)
 } finally {rmSync(base,{recursive:true,force:true})}
})

test('E-270: aviso de consumidor se limita aos campos declarados',()=>{
 const gatilho={ativo:true,porGrep:true,motivos:['x'],consumidores:[
  {arquivo:'auth/src/utils.ts',pacote:'auth',noRepo:'auth/src/utils.ts',identificadores:['outroCampo']},
  {arquivo:'front/src/useExport.ts',pacote:'front',noRepo:'front/src/useExport.ts',identificadores:['linhasExportadas']},
 ]}
 const plano={contratos:[{consumidor:'outro',arquivos:['painel/src/x.ts'],teste:'t',campos:[{nome:'linhasExportadas',unidade:'nenhuma',formato:'array',significado:'s'}]}]}
 const r=faltasDosContratos(plano,gatilho)
 assert.equal(r.avisos.length,1);assert.match(r.avisos[0],/useExport/);assert.doesNotMatch(r.avisos[0],/utils/)
})

test('E-243: especialista de testes reconhece integração sem confundir código auxiliar',()=>{
 const chagas=elenco.especialistas.find(e=>e.id==='chagas')
 const rx=new RegExp(chagas.arquivos)
 for(const nome of ['core/mysql-pools.mysql-int-spec.ts','core/mysql-pools.spec.ts','src/a.test.js']) assert.equal(rx.test(nome),true,nome)
 for(const nome of ['core/mysql-pools.ts','core/spec-helpers.ts']) assert.equal(rx.test(nome),false,nome)
})
