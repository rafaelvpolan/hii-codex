import { recomendarModo } from '../motor-core/lib/modo-de-trabalho.mjs'

export function recomendar(objetivo, arquivos = []) {
  const resultado = recomendarModo({ objetivo, arquivos })
  return { ...resultado, motivo: resultado.motivos.join('; ') }
}
