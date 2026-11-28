import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs'
import { join } from 'node:path'

// Fingerprint da árvore que o gate verá, incluindo links e modos, sem seguir links.
export function fingerprint(raiz) {
  const h = createHash('sha256')
  const inserir = valor => { const b = Buffer.isBuffer(valor) ? valor : Buffer.from(valor); h.update(`${b.length}:`); h.update(b) }
  const visitar = (dir, rel) => {
    for (const nome of readdirSync(dir).sort()) {
      if (nome === '.git') continue
      const absoluto = join(dir, nome), relativo = rel ? `${rel}/${nome}` : nome, st = lstatSync(absoluto)
      inserir(relativo); inserir(String(st.mode & 0o777))
      if (st.isDirectory()) { inserir('d'); visitar(absoluto, relativo) }
      else if (st.isSymbolicLink()) { inserir('l'); inserir(readlinkSync(absoluto)) }
      else if (st.isFile()) { inserir('f'); inserir(readFileSync(absoluto)) }
      else throw new Error(`tipo de arquivo não suportado: ${relativo}`)
    }
  }
  visitar(raiz, ''); return h.digest('hex')
}
