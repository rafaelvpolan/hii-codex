import net from 'node:net'

// Adaptador TCP local para a ponte Unix. Deve ser iniciado na namespace isolada.
export function criarEncaminhador(socketPath) {
  if (!socketPath) throw new Error('socket obrigatório')
  const servidor = net.createServer(cliente => {
    const remoto = net.connect(socketPath)
    cliente.on('error', () => remoto.destroy())
    remoto.on('error', () => cliente.destroy())
    cliente.on('close', () => remoto.destroy())
    remoto.on('close', () => cliente.destroy())
    cliente.pipe(remoto); remoto.pipe(cliente)
  })
  servidor.listen(0, '127.0.0.1')
  return servidor
}
