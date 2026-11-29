import { getOverview } from '@/api/overview'

// Diz se uma localidade tem dados de desmatamento, consultando a mesma rota da Visão
// Geral (a API responde 404 quando não há dados). O resultado fica guardado para não
// repetir a consulta a cada troca de filtro.
const cache = new Map<number, Promise<boolean>>()

export function temDadosDeDesmatamento(localidadeId: number): Promise<boolean> {
  let resultado = cache.get(localidadeId)
  if (!resultado) {
    resultado = getOverview({ localidade: localidadeId })
      .then((dados) => dados.serie_historica.length > 0)
      .catch(() => false)
    cache.set(localidadeId, resultado)
  }
  return resultado
}
