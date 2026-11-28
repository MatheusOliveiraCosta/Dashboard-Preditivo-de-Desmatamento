
<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { geoMercator, geoPath } from 'd3-geo'
import type { FeatureCollection } from 'geojson'

import { useFiltrosStore } from '@/stores/filtros'
import { useLocalidades } from '@/composables/useLocalidades'

const props = withDefaults(
  defineProps<{
    areaKm2?: number | null
    ano?: number | null
    carregando?: boolean
    compacto?: boolean
  }>(),
  {
    areaKm2: null,
    ano: null,
    carregando: false,
    compacto: false,
  }
)

const filtros = useFiltrosStore()
const { todas } = useLocalidades()

const malha = shallowRef<FeatureCollection | null>(null)
const erro = ref<string | null>(null)

// Códigos oficiais do IBGE para cada estado.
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

const localidade = computed(() =>
  todas.value.find(
    item => item.id === filtros.localidadeId
  )
)

const nomeLocalidade = computed(() => {
  if (filtros.localidadeId === null) return 'Brasil'
  return localidade.value?.nome ?? 'Localidade selecionada'
})

const estadoSelecionado = computed(() =>
  localidade.value?.tipo === 'ESTADO'
    ? localidade.value.sigla_uf
    : null
)

const formatador = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 2,
})

// Carrega o arquivo GeoJSON.
onMounted(async () => {
  try {
    const resposta = await fetch(
      `${import.meta.env.BASE_URL}geo/br-estados.geojson`
    )

    if (!resposta.ok) {
      throw new Error('Não foi possível carregar o mapa.')
    }

    const dados = await resposta.json() as FeatureCollection

    if (
      dados.type !== 'FeatureCollection' ||
      dados.features.length !== 27 ||
      dados.features.some(
        f => !siglas[String(f.properties?.codarea ?? '')]
      )
    ) {
      throw new Error('Arquivo geográfico inválido.')
    }

    malha.value = dados
  } catch (e) {
    erro.value =
      e instanceof Error ? e.message : 'Erro no mapa.'
  }
})

// Converte a malha geográfica para caminhos SVG.
const estados = computed(() => {
  if (!malha.value) return []

  const projecao = geoMercator().fitExtent(
    [[20, 20], [600, 400]],
    malha.value
  )

  const caminho = geoPath(projecao)

  return malha.value.features.map(feature => {
    const codigo = String(feature.properties?.codarea ?? '')

    return {
      sigla: siglas[codigo],
      caminho: caminho(feature) ?? '',
    }
  })
})
</script>

<template>
  <figure
    class="mapa"
    :class="{ 'mapa--compacto': props.compacto }"
  >
    <div class="mapa__cabecalho">
      <strong>Distribuição espacial</strong>
      <span>{{ nomeLocalidade }}</span>
    </div>

    <p v-if="erro" role="alert">{{ erro }}</p>

    <p v-else-if="!malha">Carregando mapa...</p>

    <svg
      v-else
      class="mapa__svg"
      viewBox="0 0 620 420"
      role="img"
      :aria-label="`Mapa do Brasil: ${nomeLocalidade}`"
    >
      <title>Localidade: {{ nomeLocalidade }}</title>

      <path
        v-for="estado in estados"
        :key="estado.sigla"
        :d="estado.caminho"
        :fill="
          estado.sigla === estadoSelecionado
            ? '#e58a24'
            : '#315a3b'
        "
        stroke="#d8e5d6"
        stroke-width="1"
        class="mapa__estado"
      >
        <title>{{ estado.sigla }}</title>
      </path>
    </svg>

    <figcaption class="mapa__informacoes">
      <strong>{{ nomeLocalidade }}</strong>

      <span v-if="props.carregando">
        Atualizando dados...
      </span>

      <span
        v-else-if="props.areaKm2 != null && props.ano != null"
      >
        {{ formatador.format(props.areaKm2) }} km²
        desmatados em {{ props.ano }}
      </span>

      <span v-else>
        Dados de desmatamento indisponíveis
      </span>
    </figcaption>

    <p class="mapa__nota">
      <template v-if="localidade?.tipo === 'BIOMA'">
        O contorno deste bioma ainda não está disponível.
      </template>
      <template v-else>
        A cor destaca a localidade analisada, não
        as áreas exatas de desmatamento.
      </template>
      Fonte cartográfica: IBGE.
    </p>
  </figure>
</template>

<style scoped>
.mapa {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 18px;
  min-height: 256px;
  background: #f0f3ed;
  border: 1px solid #d2dbd0;
  border-radius: 16px;
}

.mapa__cabecalho {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  color: #1e3b1a;
}

.mapa__cabecalho strong {
  font-size: 17px;
}

.mapa__cabecalho span {
  font-size: 13px;
  color: #52614f;
}

.mapa__svg {
  width: 100%;
  max-height: 340px;
  display: block;
}

.mapa__estado {
  transition: fill 300ms ease;
}

.mapa__informacoes {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #1e3b1a;
}

.mapa__informacoes span {
  font-size: 14px;
}

.mapa__nota {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: #657563;
}

.mapa--compacto {
  min-height: 0;
  padding: 12px;
}

.mapa--compacto .mapa__svg {
  max-height: 220px;
}

@media (prefers-reduced-motion: reduce) {
  .mapa__estado {
    transition: none;
  }
}
</style>
