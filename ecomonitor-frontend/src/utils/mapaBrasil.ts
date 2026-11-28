
import { geoMercator, geoPath } from 'd3-geo'
import type { FeatureCollection } from 'geojson'

export interface EstadoSvg {
  sigla: string
  caminho: string
}

const siglas: Record<string, string> = {
  '11': 'RO', '12': 'AC', '13': 'AM',
  '14': 'RR', '15': 'PA', '16': 'AP',
  '17': 'TO', '21': 'MA', '22': 'PI',
  '23': 'CE', '24': 'RN', '25': 'PB',
  '26': 'PE', '27': 'AL', '28': 'SE',
  '29': 'BA', '31': 'MG', '32': 'ES',
  '33': 'RJ', '35': 'SP', '41': 'PR',
  '42': 'SC', '43': 'RS', '50': 'MS',
  '51': 'MT', '52': 'GO', '53': 'DF',
}

// Cache compartilhado entre os componentes.
let cacheMapa: Promise<EstadoSvg[]> | null = null

async function processarMapa(): Promise<EstadoSvg[]> {
  const resposta = await fetch(
    `${import.meta.env.BASE_URL}geo/br-estados.geojson`
  )

  if (!resposta.ok) {
    throw new Error('Não foi possível carregar o mapa.')
  }

  const geo = await resposta.json() as FeatureCollection

  if (
    geo.type !== 'FeatureCollection' ||
    geo.features.length !== 27
  ) {
    throw new Error('GeoJSON inválido.')
  }

  const projecao = geoMercator().fitExtent(
    [[20, 20], [600, 400]],
    geo
  )

  const gerarCaminho = geoPath(projecao)

  const estados = geo.features.map(feature => {
    const codigo = String(
      feature.properties?.codarea ?? ''
    )

    const sigla = siglas[codigo]
    const caminho = gerarCaminho(feature)

    if (!sigla || !caminho) {
      throw new Error(
        `Erro ao processar estado ${codigo}`
      )
    }

    return { sigla, caminho }
  })

  if (
    new Set(estados.map(estado => estado.sigla)).size !== 27
  ) {
    throw new Error('Identificadores de estados inválidos.')
  }

  return estados
}

export function carregarMapaBrasil(): Promise<EstadoSvg[]> {
  if (!cacheMapa) {
    cacheMapa = processarMapa().catch(erro => {
      // Permite tentar novamente caso a busca falhe.
      cacheMapa = null
      throw erro
    })
  }

  return cacheMapa
}

