
import type { VisaoProjecao } from '@/types/api'

interface OpcoesRelatorio {
  visao: VisaoProjecao
  localidade: string
  imagemGrafico: string | null
}

export async function baixarRelatorioProjecao({
  visao,
  localidade,
  imagemGrafico,
}: OpcoesRelatorio): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const numero = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 2,
  })

  let y = 20

  function verificarEspaco(altura = 8) {
    if (y + altura > 278) {
      pdf.addPage()
      y = 20
    }
  }

  function titulo(texto: string) {
    verificarEspaco(12)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(13)
    pdf.text(texto, 15, y)
    y += 9
  }

  function texto(conteudo: string) {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)

    const linhas = pdf.splitTextToSize(conteudo, 180) as string[]

    for (const linha of linhas) {
      verificarEspaco(6)
      pdf.text(linha, 15, y)
      y += 6
    }

    y += 3
  }

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(20)
  pdf.text('EcoMonitor', 15, y)
  y += 10

  pdf.setFontSize(15)
  pdf.text('Relatório de Projeção de Tendência', 15, y)
  y += 12

  texto(`Localidade: ${localidade}`)
  texto(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`)

  const base = visao.serie_historica.at(-1)
  const final = visao.projecao.at(-1)

  titulo('Resumo da projeção')

  if (base) {
    texto(`Ano-base: ${base.ano} - ${numero.format(base.area_km2)} km²`)
  }

  if (final) {
    texto(
      `Projeção para ${final.ano}: ` +
        `${numero.format(final.valor_projetado_km2)} km²`,
    )
  }

  if (visao.insight) {
    titulo('Análise dos resultados')
    texto(visao.insight)
  }

  if (imagemGrafico) {
    titulo('Histórico e tendência projetada')

    const propriedades = pdf.getImageProperties(imagemGrafico)
    const altura = Math.min(
      95,
      (180 * propriedades.height) / propriedades.width,
    )

    verificarEspaco(altura + 10)
    pdf.addImage(imagemGrafico, 'PNG', 15, y, 180, altura)
    y += altura + 10
  }

  titulo('Série histórica')

  for (const ponto of visao.serie_historica) {
    texto(`${ponto.ano}: ${numero.format(ponto.area_km2)} km²`)
  }

  titulo('Projeções e intervalo de incerteza')

  for (const ponto of visao.projecao) {
    texto(
      `${ponto.ano}: ${numero.format(ponto.valor_projetado_km2)} km² ` +
        `(limites: ${numero.format(ponto.intervalo_inferior)} a ` +
        `${numero.format(ponto.intervalo_superior)} km²)`,
    )
  }

  titulo('Observações metodológicas')

  texto(
    'A projeção representa uma estimativa estatística baseada no ' +
      'histórico de desmatamento. Não representa uma previsão garantida.',
  )

  texto(
    'Os intervalos indicam a margem de incerteza apresentada pelo modelo. ' +
      'Fonte dos dados de desmatamento: PRODES/INPE.',
  )

  const nomeLocalidade = localidade
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')

  pdf.save(`ecomonitor-projecao-${nomeLocalidade}.pdf`)
}