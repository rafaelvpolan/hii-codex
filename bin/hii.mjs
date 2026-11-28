#!/usr/bin/env node
import { recomendar } from '../lib/modo.mjs'
const [comando, ...args] = process.argv.slice(2)
if (comando !== 'modo' || !args.length) {
  console.error('Uso: node bin/hii.mjs modo "objetivo" [--arquivos caminho1,caminho2]')
  process.exitCode = 2
} else {
  const i = args.indexOf('--arquivos')
  if (i >= 0 && !args[i + 1]) { console.error('--arquivos exige uma lista'); process.exitCode = 2 }
  else {
    const arquivos = i < 0 ? [] : args.splice(i, 2)[1].split(',').filter(Boolean)
    console.log(JSON.stringify(recomendar(args.join(' '), arquivos), null, 2))
  }
}
