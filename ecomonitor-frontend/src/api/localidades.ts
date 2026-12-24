import localidadesMock from '@/mocks/localidades.json'
import type { Localidade } from '@/types/api'
import { apiGet, FONTE } from './client'
import { lerLocalidades } from './estatico'

export async function getLocalidades(): Promise<Localidade[]> {
  if (FONTE === 'mock') return localidadesMock as Localidade[]
  if (FONTE === 'api') return apiGet<Localidade[]>('/api/v1/localidades')
  return lerLocalidades()
}
