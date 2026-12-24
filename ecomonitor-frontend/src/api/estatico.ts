// Leitura dos arquivos prontos de public/dados (gerados por etl/pipeline/exportar.py).
import type {
  ClimateCorrelationResponse,
  Localidade,
  OverviewResponse,
  Resumo,
  VisaoProjecao,
} from '@/types/api'

export interface DadosLocalidade {
  overview: Omit<OverviewResponse, 'atualizado_em'>
  clima: Record<'historico' | '5anos' | '1ano', Omit<ClimateCorrelationResponse, 'atualizado_em'>> | null
  projecao: VisaoProjecao | null
}

// Cada arquivo é baixado uma vez só; trocar de tela não faz novo pedido.
const cache = new Map<string, Promise<unknown>>()

function ler<T>(nome: string): Promise<T> {
  let promessa = cache.get(nome)
  if (!promessa) {
    promessa = fetch(`${import.meta.env.BASE_URL}dados/${nome}.json`).then((r) => {
      if (!r.ok) throw new Error('Não foi possível carregar os dados. Verifique sua conexão.')
      return r.json()
    })
    promessa.catch(() => cache.delete(nome)) // permite tentar de novo
    cache.set(nome, promessa)
  }
  return promessa as Promise<T>
}

export const lerResumo = () => ler<Resumo>('resumo')
export const lerLocalidades = () => ler<Localidade[]>('localidades')

/** Dados de uma localidade (sem id = Brasil); null quando ela não tem desmatamento medido. */
export async function lerLocalidade(id?: number | null): Promise<DadosLocalidade | null> {
  if (id == null) return ler<DadosLocalidade>('brasil')
  const { com_dados } = await lerResumo()
  return com_dados.includes(id) ? ler<DadosLocalidade>(String(id)) : null
}
