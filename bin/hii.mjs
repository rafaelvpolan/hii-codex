#!/usr/bin/env node
import { recomendar } from '../lib/modo.mjs'
import { validarArgumentos } from '../motor-core/lib/argv.mjs'
import { raizDoRepo } from '../motor-core/lib/git.mjs'
import { arquivoDaBase, registrar, relatarBase } from '../motor-core/lib/base.mjs'
const [comando, ...args] = process.argv.slice(2)
const uso = 'Uso: node bin/hii.mjs modo "objetivo" [--arquivos caminho1,caminho2] [--json] | base [nota "chave" "texto"]'
try {
  if (!['modo', 'base'].includes(comando)) throw new Error(uso)
  if (validarArgumentos(comando, args).ajuda) console.log(uso)
  else if (comando === 'base') {
    if (args.includes('--payload')) throw new Error('base --payload exige contexto de execução ainda não integrado')
    const raiz = await raizDoRepo(process.cwd())
    if (args.length === 0) console.log(relatarBase(raiz))
    else if (args[0] === 'nota' && args.length >= 3 && args[1].trim() && args.slice(2).join(' ').trim()) {
      const chave = args[1].trim(), texto = args.slice(2).join(' ').trim()
      registrar(raiz, { tipo: 'nota', chave, texto })
      console.log(`anotado: ${chave}\n${arquivoDaBase(raiz)}`)
    } else throw new Error('uso: base [nota "chave" "texto"]')
  } else {
    const i = args.indexOf('--arquivos')
    if (i !== -1 && args.lastIndexOf('--arquivos') !== i) throw new Error('--arquivos deve ser informado uma vez')
    const arquivos = i < 0 ? [] : args.splice(i, 2)[1].split(',').filter(Boolean)
    const j = args.indexOf('--json'); if (j >= 0) args.splice(j, 1)
    if (!args.join(' ').trim()) throw new Error(uso)
    console.log(JSON.stringify(recomendar(args.join(' '), arquivos), null, 2))
  }
} catch (e) { console.error(e.message); process.exitCode = 2 }
