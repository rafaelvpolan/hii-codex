#!/usr/bin/env node
import { recomendar } from '../lib/modo.mjs'
import { validarArgumentos } from '../motor-core/lib/argv.mjs'
const [comando, ...args] = process.argv.slice(2)
const uso = 'Uso: node bin/hii.mjs modo "objetivo" [--arquivos caminho1,caminho2] [--json]'
try {
  if (comando !== 'modo') throw new Error(uso)
  if (validarArgumentos(comando, args).ajuda) console.log(uso)
  else {
    const i = args.indexOf('--arquivos')
    if (i !== -1 && args.lastIndexOf('--arquivos') !== i) throw new Error('--arquivos deve ser informado uma vez')
    const arquivos = i < 0 ? [] : args.splice(i, 2)[1].split(',').filter(Boolean)
    const j = args.indexOf('--json'); if (j >= 0) args.splice(j, 1)
    if (!args.join(' ').trim()) throw new Error(uso)
    console.log(JSON.stringify(recomendar(args.join(' '), arquivos), null, 2))
  }
} catch (e) { console.error(e.message); process.exitCode = 2 }
