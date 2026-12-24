import projectionMock from '@/mocks/projection.json'
import type { ProjectionParams, ProjectionResponse } from '@/types/api'
import { apiGet, erroSemDados, FONTE } from './client'
import { lerLocalidade } from './estatico'

const ROTA = '/api/v1/projection'

export async function getProjecao(params: ProjectionParams = {}): Promise<ProjectionResponse> {
  if (FONTE === 'mock') {
    // Imita a API: a visão regional só existe quando há uma localidade selecionada.
    const mock = projectionMock as ProjectionResponse
    return { ...mock, regional: params.localidade ? mock.regional : null }
  }
  if (FONTE === 'api') return apiGet<ProjectionResponse>(ROTA, { ...params })

  const [brasil, local] = await Promise.all([
    lerLocalidade(),
    params.localidade == null ? null : lerLocalidade(params.localidade),
  ])
  if (!brasil?.projecao) throw erroSemDados(ROTA)
  if (params.localidade != null && !local?.projecao) throw erroSemDados(ROTA)
  return { geral: brasil.projecao, regional: local?.projecao ?? null, atualizado_em: null }
}
