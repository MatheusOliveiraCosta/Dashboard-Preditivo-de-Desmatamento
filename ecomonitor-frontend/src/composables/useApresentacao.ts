import { computed, ref } from 'vue'
import { useCorrelacaoClimatica } from '@/composables/useCorrelacaoClimatica'
import { useOverview } from '@/composables/useOverview'
import { useProjecaoTendencia } from '@/composables/useProjecaoTendencia'

// Quantos anos o gráfico "Evolução do Desmatamento" mostra (no Figma: '14 a '24).
export const ANOS_NA_APRESENTACAO = 10

export type IdSlide = 'evolucao' | 'correlacao' | 'projecao'

export function useApresentacao() {
  const overview = useOverview()
  const projecao = useProjecaoTendencia()
  const correlacao = useCorrelacaoClimatica()

  // O Modo Apresentação ignora o filtro de período e mostra sempre os últimos anos.
  const serieEvolucao = computed(
    () => overview.dados.value?.serie_historica.slice(-ANOS_NA_APRESENTACAO) ?? [],
  )
  const totalAcumulado = computed(() =>
    serieEvolucao.value.reduce((soma, ponto) => soma + ponto.area_km2, 0),
  )

  // Correlação com o clima: só entra na apresentação se houver ao menos 2 anos
  // (com o filtro de 1 ano a tela de correlação mostra barras, não um gráfico de linhas).
  const serieCorrelacao = computed(() => correlacao.serie.value)
  const temCorrelacao = computed(() => serieCorrelacao.value.length >= 2)
  const temperaturaMedia = computed(() => {
    const serie = serieCorrelacao.value
    if (serie.length === 0) return null
    return serie.reduce((soma, p) => soma + p.temperatura_media_c, 0) / serie.length
  })

  // Com uma localidade selecionada, mostra a projeção regional; senão, a geral.
  const visaoProjecao = computed(
    () => projecao.dados.value?.regional ?? projecao.dados.value?.geral ?? null,
  )
  const valorFinalProjecao = computed(() => visaoProjecao.value?.projecao.at(-1) ?? null)

  const todosSlides: { id: IdSlide; titulo: [string, string] }[] = [
    { id: 'evolucao', titulo: ['Evolução do', 'Desmatamento'] },
    { id: 'correlacao', titulo: ['Desmatamento', 'e Clima'] },
    { id: 'projecao', titulo: ['Projeção do', 'Desmatamento'] },
  ]
  const slides = computed(() =>
    todosSlides.filter((s) => s.id !== 'correlacao' || temCorrelacao.value),
  )
  const indice = ref(0)
  const slide = computed(() => {
    const lista = slides.value
    return lista[Math.min(indice.value, lista.length - 1)] ?? todosSlides[0]!
  })

  function proximo() {
    indice.value = (indice.value + 1) % slides.value.length
  }
  function anterior() {
    indice.value = (indice.value - 1 + slides.value.length) % slides.value.length
  }
  function irPara(posicao: number) {
    indice.value = Math.max(0, Math.min(posicao, slides.value.length - 1))
  }

  return {
    slides,
    indice,
    slide,
    proximo,
    anterior,
    irPara,
    serieEvolucao,
    serieCorrelacao,
    temperaturaMedia,
    totalAcumulado,
    visaoProjecao,
    valorFinalProjecao,
    erro: computed(() => overview.erro.value ?? projecao.erro.value ?? correlacao.erro.value),
  }
}
