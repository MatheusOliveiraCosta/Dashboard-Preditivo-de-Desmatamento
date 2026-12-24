import overviewMock from '@/mocks/overview.json'
import type { OverviewParams, OverviewResponse } from '@/types/api'
import { apiGet, erroSemDados, FONTE } from './client'
import { lerLocalidade } from './estatico'

const ROTA = '/api/v1/overview'

export async function getOverview(params: OverviewParams = {}): Promise<OverviewResponse> {
  // No modo mock a resposta é sempre a mesma, independente do filtro de localidade.
  if (FONTE === 'mock') return overviewMock as OverviewResponse
  if (FONTE === 'api') return apiGet<OverviewResponse>(ROTA, { ...params })
  const dados = await lerLocalidade(params.localidade)
  if (!dados) throw erroSemDados(ROTA)
  return { ...dados.overview, atualizado_em: null }
}
