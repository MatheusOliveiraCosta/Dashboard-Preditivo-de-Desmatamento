import climateMock from '@/mocks/climate-correlation.json'
import type { ClimateCorrelationParams, ClimateCorrelationResponse } from '@/types/api'
import { apiGet, erroSemDados, FONTE } from './client'
import { lerLocalidade } from './estatico'

const ROTA = '/api/v1/climate-correlation'

export async function getCorrelacaoClimatica(
  params: ClimateCorrelationParams = {},
): Promise<ClimateCorrelationResponse> {
  // No modo mock a resposta é sempre a mesma, independente do filtro de localidade.
  if (FONTE === 'mock') return climateMock as ClimateCorrelationResponse
  if (FONTE === 'api') return apiGet<ClimateCorrelationResponse>(ROTA, { ...params })

  const clima = (await lerLocalidade(params.localidade))?.clima
  if (!clima) throw erroSemDados(ROTA)
  // Os indicadores de cada período do filtro (tudo, 5 anos, 1 ano) já vêm calculados.
  const periodo =
    params.ano_inicio === undefined
      ? 'historico'
      : params.ano_inicio === params.ano_fim
        ? '1ano'
        : '5anos'
  return { ...clima[periodo], atualizado_em: null }
}
