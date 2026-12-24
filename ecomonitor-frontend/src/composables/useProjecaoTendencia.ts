import { computed, ref, watch } from 'vue'
import { getProjecao } from '@/api/projection'
import { useFiltrosStore } from '@/stores/filtros'
import type { ProjectionResponse } from '@/types/api'

export type TipoVisao = 'geral' | 'regional'

export function useProjecaoTendencia() {
  const filtros = useFiltrosStore()
  const dados = ref<ProjectionResponse | null>(null)
  const carregando = ref(false)
  const erro = ref<string | null>(null)
  const tipoVisao = ref<TipoVisao>('geral')

  let idRequisicao = 0

  async function carregar() {
    const idAtual = ++idRequisicao
    carregando.value = true
    erro.value = null
    try {
      const resposta = await getProjecao({ localidade: filtros.localidadeId })
      if (idAtual === idRequisicao) dados.value = resposta
    } catch (e) {
      if (idAtual !== idRequisicao) return
      dados.value = null // não mostra a projeção da localidade anterior
      erro.value = e instanceof Error ? e.message : 'Não foi possível carregar os dados.'
    } finally {
      if (idAtual === idRequisicao) carregando.value = false
    }
  }

  watch(() => filtros.localidadeId, carregar, { immediate: true })

  const regionalDisponivel = computed(() => dados.value?.regional != null)

  // Com um estado ou bioma selecionado, a tela abre na visão regional (a mesma que o
  // Modo Apresentação mostra); sem filtro, volta para a geral. O botão continua alternando.
  watch(
    regionalDisponivel,
    (disponivel) => {
      tipoVisao.value = disponivel ? 'regional' : 'geral'
    },
    { immediate: true },
  )

  const visao = computed(() => {
    if (!dados.value) return null
    return tipoVisao.value === 'regional' && dados.value.regional
      ? dados.value.regional
      : dados.value.geral
  })

  const base = computed(() => visao.value?.serie_historica.at(-1) ?? null)
  const final = computed(() => visao.value?.projecao.at(-1) ?? null)
  const primeiroAnoProjetado = computed(() => visao.value?.projecao[0]?.ano)

  return {
    dados,
    visao,
    tipoVisao,
    regionalDisponivel,
    base,
    final,
    primeiroAnoProjetado,
    carregando,
    erro,
    recarregar: carregar,
  }
}
