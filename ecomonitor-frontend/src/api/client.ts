// De onde vêm os dados (variável VITE_FONTE_DADOS):
//   estatico (padrão)  arquivos prontos em public/dados, gerados pelo ETL toda semana
//   api                API FastAPI em VITE_API_URL (desenvolvimento do backend)
//   mock               JSON fictício de src/mocks
type Fonte = 'estatico' | 'api' | 'mock'
export const FONTE = (import.meta.env.VITE_FONTE_DADOS ?? 'estatico') as Fonte

const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

const SEM_DADOS: [trecho: string, mensagem: string][] = [
  [
    '/overview',
    'Não foi possível encontrar dados de desmatamento para a localidade selecionada. Experimente outro estado ou bioma.',
  ],
  [
    '/projection',
    'Não há dados de desmatamento suficientes para projetar a tendência desta localidade. Experimente outro estado ou bioma.',
  ],
  ['/climate-correlation', 'Não existem dados climáticos suficientes para a localidade selecionada.'],
]

export function erroSemDados(caminho: string): Error {
  const achado = SEM_DADOS.find(([trecho]) => caminho.includes(trecho))
  return new Error(achado?.[1] ?? 'Os dados solicitados não foram encontrados.')
}

export async function apiGet<T>(path: string, params: Record<string, unknown> = {}): Promise<T> {
  const url = new URL(path, BASE_URL)
  for (const [chave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null) url.searchParams.set(chave, String(valor))
  }
  const resposta = await fetch(url)
  if (resposta.status === 404) throw erroSemDados(path)
  if (!resposta.ok) {
    throw new Error(`Não foi possível carregar os dados (HTTP ${resposta.status}).`)
  }
  return (await resposta.json()) as T
}
