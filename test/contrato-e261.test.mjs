import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { gatilhoDeRisco, semArquivosCitados, faltasDasTabelas, problemaDasTabelas } from '../motor-core/lib/risco.mjs'
import { membrosDoProdutor, declaradosForaDosProdutores, gatilhoDeContrato, soProduzOIdentificador, consumidoresDaSaida, gatilhoTextualDeContrato, nomeGenerico } from '../motor-core/lib/contratos.mjs'

function repositorio(t, arquivos) {
  const raiz = mkdtempSync(join(tmpdir(), 'hii-e261-'))
  t.after(() => rmSync(raiz, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', ['-c', 'user.email=teste@example.invalid', '-c', 'user.name=Teste', ...args], { cwd: raiz, encoding: 'utf8' })
  const escrever = (path, conteudo) => { mkdirSync(dirname(join(raiz, path)), { recursive: true }); writeFileSync(join(raiz, path), conteudo) }
  git('init', '-q')
  for (const [path, conteudo] of Object.entries(arquivos)) escrever(path, conteudo)
  git('add', '.'); git('commit', '-qm', 'base')
  return { raiz, git, escrever }
}

test('E-261: membro somente lido não vira saída; membro escrito e DTO de resposta preservam alerta', t => {
  const entidade = 'core/src/user.entity.ts'
  const previstos = ['core/src/relatorio/']
  const { raiz, git, escrever } = repositorio(t, {
    'core/package.json': '{}', 'auth/package.json': '{}',
    [entidade]: 'export interface IUserIdentity {\n  branchDataAccess: number;\n}\n',
    'auth/src/flags.ts': 'export const flags = {\n  branchDataAccess: true,\n}\n',
    'auth/src/uso.ts': 'export const x = flags.branchDataAccess\n',
  })
  const textos = ['O DTO de query le branchDataAccess para selecionar o escopo.']
  assert.deepEqual(membrosDoProdutor(raiz, ['branchDataAccess'], ['core']), [{ id: 'branchDataAccess', arquivo: entidade }])
  const lido = gatilhoDeContrato({ raiz, textos, previstos })
  assert.deepEqual(lido.consumidores, []); assert.equal(lido.ativo, false)
  const escrito = gatilhoDeContrato({ raiz, textos, previstos: [...previstos, entidade] })
  assert.ok(escrito.consumidores.length > 0)
  escrever('core/src/relatorio/scope.ts', 'export interface Scope {\n  branchDataAccess: number;\n}\n')
  git('add', '.')
  assert.equal(declaradosForaDosProdutores(raiz, ['branchDataAccess'], ['core'], previstos).has('branchDataAccess'), false)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO da resposta vai ao app'], previstos }).ativo, true)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO de query e usado internamente'], previstos }).ativo, false)
  assert.equal(gatilhoDeContrato({ raiz, textos: ['O DTO de saída vai ao app'], previstos: [entidade] }).ativo, true)
  const literal = repositorio(t, { 'core/package.json': '{}', 'core/src/x.ts': 'export const x = {\n  branchDataAccess: 1,\n}\n' })
  assert.deepEqual(membrosDoProdutor(literal.raiz, ['branchDataAccess'], ['core']), [])
})

test('E-255: produtores de campos homônimos não são consumidores; leitores reais são', t => {
  const { raiz, git, escrever } = repositorio(t, {
    'core/package.json': '{}', 'core/src/saida.ts': 'export const value = 1\n',
    'backend/composer.json': '{}',
    'backend/src/controller.php': "<?php\nreturn ['creditsCents' => $totais->credito, 'refundsCents' => $totais->estorno];\n",
  })
  const ids = ['creditsCents', 'refundsCents']
  assert.deepEqual(consumidoresDaSaida(raiz, ids, ['core']), [])
  escrever('backend/src/leitor.php', "<?php\nreturn $item['creditsCents'] - $item->refundsCents;\n")
  escrever('frontend/package.json', '{}')
  escrever('frontend/src/Total.tsx', 'export const total = t => t.creditsCents - t.refundsCents\n')
  git('add', '.')
  assert.deepEqual(consumidoresDaSaida(raiz, ids, ['core']).map(c => c.arquivo).sort(), ['backend/src/leitor.php','frontend/src/Total.tsx'])
  assert.equal(soProduzOIdentificador('const f = t => ({ creditsCents: t.c })', 'creditsCents'), true)
  assert.equal(soProduzOIdentificador('interface T { creditsCents: number }', 'creditsCents'), false)
  assert.equal(soProduzOIdentificador("$x = $item['creditsCents'];", 'creditsCents'), false)
  assert.equal(gatilhoTextualDeContrato(['card 2720, cards #2721']).ativo, false)
  assert.equal(gatilhoTextualDeContrato(['o card da tela mostra o total']).ativo, true)
})

test('E-257: nome de arquivo citado não produz risco e declaração preexistente não vira saída', t => {
  const arq = 'core/src/service.ts'
  assert.equal(gatilhoDeRisco({ textos: ['veja core/src/transaction.repository.ts'], arquivos: [arq] }).ativo, false)
  assert.equal(gatilhoDeRisco({ textos: ['leia dentro de uma transaction'], arquivos: [arq] }).ativo, true)
  assert.equal(semArquivosCitados('veja a.lock.ts e core/queue/x.processor.ts').includes('lock'), false)
  const plano = { objetivo: 'ler com lock de leitura', microtasks: [{ id:'c', titulo:'c', instrucao:'i', arquivos:[arq] }] }
  assert.match(faltasDasTabelas({ ...plano, corridas: [] }).faltas.join(' '), /semCorridas/)
  assert.deepEqual(faltasDasTabelas({ ...plano, corridas: [], semCorridas:'a tarefa só lê e não altera estado' }).faltas, [])
  assert.equal(problemaDasTabelas({ corridas: [], semCorridas:'  ' }).campo, 'semCorridas')
  const logger = 'core/src/logger.ts'
  const { raiz } = repositorio(t, {
    'core/package.json':'{}', [arq]:'export class Reader {}\n',
    [logger]:'export class CustomLoggerService {}\n',
    'auth/package.json':'{}', 'auth/src/logger.ts':'export class CustomLoggerService {}\n',
    'auth/src/main.ts':"import { CustomLoggerService } from './logger'\nconst x = new CustomLoggerService()\n",
  })
  const textos = ['o leitor injeta o CustomLoggerService do core no Reader']
  assert.deepEqual(gatilhoDeContrato({ raiz, textos, previstos:[arq] }).consumidores, [])
  assert.equal(gatilhoDeContrato({ raiz, textos, previstos:[arq,logger] }).consumidores.length, 2)
})

test('E-241: opções da biblioteca não suprimem leituras reais de saída homônima',t=>{
 const {raiz,escrever}=repositorio(t,{
  'core/package.json':JSON.stringify({dependencies:{mysql:'1'}}),
  'core/src/pool.ts':"import { createPool } from 'mysql'\nexport const pool = createPool({})\n",
  'auth/package.json':'{}',
  'auth/src/desestruturacao.ts':"import { createPool } from 'mysql'\nlet x, y; ({connectionLimit: x, waitForConnections: y} = resposta)\n",
  'auth/src/somente.ts':"import { createPool } from 'mysql'\nexport const p = createPool({connectionLimit: 5, waitForConnections: true})\n",
  'auth/src/consumer.ts':"import { createPool } from 'mysql'\nconst p = createPool({connectionLimit: 5, waitForConnections: 0})\nexport const total = resposta.connectionLimit + resposta.waitForConnections\n",
 })
 escrever('core/node_modules/mysql/lib/config.js','exports.fields = ["connectionLimit", "waitForConnections"]\n')
 const ids=['connectionLimit','waitForConnections']
 const consumidores=consumidoresDaSaida(raiz,ids,['core'],[],['mysql'])
 assert.deepEqual(consumidores.map(x=>x.arquivo).sort(),['auth/src/consumer.ts','auth/src/desestruturacao.ts'])
 assert.deepEqual(consumidores[0].identificadores.sort(),ids.sort())
})

test('E-238: nomes genéricos isolados não criam consumidor; nomes de domínio continuam acionando',t=>{
 const {raiz}=repositorio(t,{
  'core/package.json':'{}', 'core/src/job.ts':'export const a=1\n', 'front/package.json':'{}',
  'front/src/Poll.tsx':'export const Poll = () => ({ readState, intervalMs, branchIds })\n',
  'front/src/Relatorio.tsx':'export const R = ({result}) => result.reservaMensal + result.clienteElegivel\n',
 })
 const gen=gatilhoDeContrato({raiz,textos:['o job le readState, intervalMs e branchIds e monta o payload da fila'],previstos:['core/src/job.ts','core/src/novo.ts']})
 assert.equal(gen.porGrep,false);assert.equal(gen.ativo,false)
 assert.equal(nomeGenerico('pollingReserva'),false)
 const dominio=gatilhoDeContrato({raiz,textos:['o retorno reservaMensal e clienteElegivel'],previstos:['core/src/job.ts','core/src/novo.ts']})
 assert.equal(dominio.porGrep,true);assert.equal(dominio.consumidores[0].arquivo,'front/src/Relatorio.tsx')
})
