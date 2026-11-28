import net from 'node:net'
import { chmodSync } from 'node:fs'

// Ponte CONNECT por socket Unix. A rede privada deve ser criada separadamente.
export function criarPonte({ socketPath, destinos, timeoutMs = 30000 }) {
  if (!socketPath || !Array.isArray(destinos) || !destinos.length) throw new Error('socket e destinos são obrigatórios')
  const permitidos = new Set(destinos.map(s => String(s).toLowerCase()))
  const servidor = net.createServer(cliente => {
    let dados = Buffer.alloc(0), remoto = null, finalizado = false
    cliente.setTimeout(timeoutMs, () => cliente.destroy())
    cliente.on('error', () => { remoto?.destroy() })
    cliente.on('close', () => remoto?.destroy())
    const recusar = () => { if (finalizado) return; finalizado = true; cliente.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n') }
    const receber = chunk => {
      dados = Buffer.concat([dados, chunk]); if (dados.length > 8192) return recusar()
      const fim = dados.indexOf('\r\n\r\n'); if (fim < 0) return
      cliente.off('data', receber); cliente.pause()
      const primeira = dados.subarray(0, fim).toString('ascii').split('\r\n')[0]
      const m = /^CONNECT ([a-z0-9.-]+):([0-9]{1,5}) HTTP\/1\.[01]$/i.exec(primeira)
      if (!m || !permitidos.has(`${m[1].toLowerCase()}:${m[2]}`) || Number(m[2]) < 1 || Number(m[2]) > 65535) return recusar()
      remoto = net.connect({ host: m[1], port: Number(m[2]) })
      remoto.setTimeout(timeoutMs, () => remoto.destroy())
      remoto.on('error', () => cliente.destroy())
      remoto.on('close', () => cliente.destroy())
      remoto.once('connect', () => {
        if (cliente.destroyed) return remoto.destroy()
        finalizado = true; cliente.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        const restante = dados.subarray(fim + 4); if (restante.length) remoto.write(restante)
        cliente.pipe(remoto); remoto.pipe(cliente)
      })
    }
    cliente.on('data', receber)
  })
  servidor.on('listening', () => chmodSync(socketPath, 0o600))
  servidor.listen(socketPath)
  return servidor
}
