import test from 'node:test'
import assert from 'node:assert/strict'
import { classificar, aplicarFaixa, contarAgentes, categoriaDoArquivo, gatilhoDeRisco, textoDoAutor } from '../skills/hii-review-pr/triagem.mjs'

const arquivo = (path, additions, deletions = 0) => ({ path, additions, deletions })
const diff = (path, linhas = ['const x = 1']) => `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -0,0 +1,${linhas.length} @@\n${linhas.map(l => `+${l}`).join('\n')}\n`
const classifica = (arquivos, extra = {}, opcoes = {}) => classificar({ titulo: 'ajuste', corpo: '', arquivos, diff: arquivos.map(a => diff(a.path)).join(''), ...extra }, opcoes)
test('E-218: seleção proporcional de lentes para documentação, produção e risco', () => {
  const docs = classifica([arquivo('README.md', 10)])
  assert.equal(docs.faixa, 'leve'); assert.equal(docs.lentes.length, 0)
  const leve = classifica([arquivo('src/report/format.ts', 40, 20)])
  assert.equal(leve.faixa, 'leve'); assert.deepEqual(leve.lentes.map(l => l.id), ['qualidade'])
  assert.equal(classifica([arquivo('src/report/format.ts', 61)]).faixa, 'media')
  const dados = classifica([arquivo('db/migrations/nova.sql', 12)])
  assert.equal(dados.faixa, 'pesada'); assert.ok(dados.lentes.some(l => l.id === 'dados'))
  assert.ok(dados.lentes.every(l => l.modelo === 'padrao-cli-codex'))
  assert.equal(categoriaDoArquivo('AGENTS.md'), 'contrato')
  assert.equal(classifica([arquivo('AGENTS.md', 2)]).faixa, 'pesada')
})
test('E-218: informação insuficiente ou inválida aumenta a faixa e não pode ser rebaixada', () => {
  const ausente = classifica([arquivo('src/a.ts', 3)], { diff: null })
  assert.equal(ausente.faixa, 'pesada'); assert.equal(aplicarFaixa(ausente, 'leve').faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 3)], { diff: '' }).faixa, 'pesada')
  const parcial = classifica([arquivo('src/a.ts', 3), arquivo('src/b.ts', 1)], { diff: diff('src/a.ts') })
  assert.equal(parcial.faixa, 'pesada'); assert.match(parcial.motivos.join(' '), /ausentes do diff: src\/b.ts/)
  assert.equal(classifica([arquivo('src/a.ts', -1)]).faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 0.5)]).faixa, 'pesada')
  const leve = classifica([arquivo('README.md', 1)])
  assert.equal(aplicarFaixa(leve, 'pesada').faixa, 'pesada')
  assert.equal(classifica([arquivo('src/a.ts', 1)], { esperados: 2 }).faixa, 'pesada')
})
test('E-218: contagem informa agentes sem presumir modelo externo', () => {
  assert.deepEqual(contarAgentes([{ lentes: [{}, {}], conjunto: true }, { lentes: [{}] }]), { total: 4, lentes: 3, conjuntos: 1, modelo: 'padrao-cli-codex' })
})

test('E-220: negação textual e ícones não escondem sinais reais de risco', () => {
  const backend = 'src/core/usecase.ts'
  const tela = 'frontend/src/components/Modal.tsx'
  const verificar = (corpo, caminhos, linhas = {}) => gatilhoDeRisco({ titulo: 'ajuste', corpo, arquivos: caminhos.map(path => ({ path, categoria: categoriaDoArquivo(path) })), adicionadas: new Map(Object.entries(linhas)) }).ativo
  assert.equal(verificar('sem job e sem fila', [backend]), false)
  assert.equal(verificar('sem job, mas com fila', [backend]), true)
  assert.equal(verificar('', [tela, backend], { [tela]: ["import { Lock } from 'lucide-react'", '<Lock />'] }), false)
  assert.equal(verificar('', [backend], { [backend]: ['const x = new Lock()'] }), true)
  assert.equal(verificar('', [backend], { [backend]: ['retry: false'] }), false)
  assert.equal(verificar('', [backend], { [backend]: ['retry: 3'] }), true)
})

test('E-223: cabeçalhos e comentários do template não escondem o texto do autor', () => {
  const arq = arquivo('src/core/usecase.ts', 20)
  const sinal = corpo => classifica([arq], { corpo }).sinais.gatilho
  assert.equal(sinal('## Backend: descreva jobs\n\nAjusta o formato.'), false)
  assert.equal(sinal('## Backend\n\nNovo job de fila.'), true)
  assert.equal(sinal('Ajuste. <!-- retry ou cron -->'), false)
  assert.equal(sinal('Ajuste. <!-- retry sem fechamento'), true)
  assert.equal(sinal('Ajuste. <!-- retry --> e retry no código.'), true)
  assert.equal(sinal('#jobs sem espaço'), true)
  assert.equal(textoDoAutor('a\n<!-- x\ny -->\n## T\nb'), 'a\n\nb')
})


test('E-218: lista e quantidade esperada inválidas não reduzem a faixa',()=>{
 const doc=arquivo('README.md',1);
 for(const entrada of [null,{}, {arquivos:'README.md'}, {arquivos:[null]}, {arquivos:[{path:42}]},
  {arquivos:[doc],esperados:null}, {arquivos:[doc],esperados:'desconhecido'}, {arquivos:[doc],esperados:-1}, {arquivos:[doc],esperados:0},
  {arquivos:[doc,doc],esperados:2}]) {
  const r=classificar(entrada);assert.equal(r.faixa,'pesada',JSON.stringify(entrada));assert.equal(r.sinais.desconhecido,true);
 }
});
