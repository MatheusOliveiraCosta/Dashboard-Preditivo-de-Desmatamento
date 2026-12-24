import { FONTE } from '@/api/client'
import { lerResumo } from '@/api/estatico'
import { getOverview } from '@/api/overview'

// Diz se uma localidade tem dados de desmatamento. No modo estático a lista já vem pronta;
// na API, consulta a mesma rota da Visão Geral (404 = sem dados).
const cache = new Map<number, Promise<boolean>>()

export async function temDadosDeDesmatamento(localidadeId: number): Promise<boolean> {
  if (FONTE === 'estatico') return (await lerResumo()).com_dados.includes(localidadeId)

  let resultado = cache.get(localidadeId)
  if (!resultado) {
    resultado = getOverview({ localidade: localidadeId })
      .then((dados) => dados.serie_historica.length > 0)
      .catch(() => false)
    cache.set(localidadeId, resultado)
  }
  return resultado
}
