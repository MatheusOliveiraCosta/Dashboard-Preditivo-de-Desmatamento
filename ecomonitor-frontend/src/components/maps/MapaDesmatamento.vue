

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'

import { useFiltrosStore } from '@/stores/filtros'
import { useLocalidades } from '@/composables/useLocalidades'
import { useResumo } from '@/composables/useResumo'
import {
  carregarMapaBrasil,
  type EstadoSvg,
} from '@/utils/mapaBrasil'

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

const estados = shallowRef<EstadoSvg[]>([])
const erro = ref<string | null>(null)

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

// Cor pela área desmatada no último ano. Estado sem taxa anual do PRODES fica cinza.
const FAIXAS = [
  { ate: 100, cor: '#fbe3c6', rotulo: 'até 100' },
  { ate: 250, cor: '#f5bb80', rotulo: '100 a 250' },
  { ate: 500, cor: '#e88b48', rotulo: '250 a 500' },
  { ate: 1500, cor: '#c4571f', rotulo: '500 a 1.500' },
  { ate: Infinity, cor: '#86300f', rotulo: 'mais de 1.500' },
]
const SEM_DADO = '#d9e0d6'

const resumo = useResumo()
const mapa = computed(() => resumo.value?.mapa ?? null)

const area = (sigla: string) => mapa.value?.estados[sigla]

function cor(sigla: string) {
  const valor = area(sigla)
  if (valor === undefined) return SEM_DADO
  return FAIXAS.find((f) => valor <= f.ate)!.cor
}

function dica(sigla: string) {
  const nome = todas.value.find((l) => l.sigla_uf === sigla)?.nome ?? sigla
  const valor = area(sigla)
  return valor === undefined ? `${nome}: sem dado` : `${nome}: ${formatador.format(valor)} km²`
}

// O estado escolhido é desenhado por último para o contorno não ficar escondido.
const estadosOrdenados = computed(() =>
  [...estados.value].sort(
    (a, b) => Number(a.sigla === estadoSelecionado.value) - Number(b.sigla === estadoSelecionado.value),
  ),
)

// Tocar em um estado com dado filtra por ele; tocar de novo volta para o Brasil.
function escolher(sigla: string) {
  if (area(sigla) === undefined) return
  const id = todas.value.find((l) => l.sigla_uf === sigla)?.id ?? null
  filtros.selecionarEstado(filtros.estadoId === id ? null : id)
}

const formatador = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 2,
})

onMounted(async () => {
  try {
    estados.value = await carregarMapaBrasil()
  } catch (e) {
    erro.value =
      e instanceof Error ? e.message : 'Erro no mapa.'
  }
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

    <p v-else-if="estados.length === 0">
        Carregando mapa...
    </p>

    <svg
      v-else
      class="mapa__svg"
      viewBox="0 0 620 420"
      role="img"
      :aria-label="`Mapa do Brasil: ${nomeLocalidade}`"
    >
      <title>Localidade: {{ nomeLocalidade }}</title>

      <path
        v-for="estado in estadosOrdenados"
        :key="estado.sigla"
        :d="estado.caminho"
        :fill="cor(estado.sigla)"
        class="mapa__estado"
        :class="{
          'mapa__estado--com-dado': area(estado.sigla) !== undefined,
          'mapa__estado--ativo': estado.sigla === estadoSelecionado,
        }"
        @click="escolher(estado.sigla)"
      >
        <title>{{ dica(estado.sigla) }}</title>
      </path>
    </svg>

    <div v-if="mapa" class="mapa__legenda">
      <strong>km² em {{ mapa.ano }}</strong>
      <ul>
        <li v-for="faixa in FAIXAS" :key="faixa.rotulo">
          <span :style="{ background: faixa.cor }" aria-hidden="true" />{{ faixa.rotulo }}
        </li>
        <li><span :style="{ background: SEM_DADO }" aria-hidden="true" />sem dado</li>
      </ul>
    </div>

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
        O mapa mostra estados; o contorno deste bioma ainda não está disponível.
      </template>
      <template v-else>
        Toque em um estado colorido para filtrar. O INPE publica a taxa anual por
        estado só para a Amazônia Legal.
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
  stroke: #ffffff;
  stroke-width: 1;
  stroke-linejoin: round;
  transition: fill 300ms ease;
}

.mapa__estado--com-dado {
  cursor: pointer;
}

.mapa__estado--com-dado:hover {
  filter: brightness(0.92);
}

.mapa__estado--ativo {
  stroke: var(--color-primary);
  stroke-width: 3;
}

.mapa__legenda {
  font-size: 12px;
  color: #42493e;
}

.mapa__legenda ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.mapa__legenda li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.mapa__legenda li span {
  width: 12px;
  height: 12px;
  border-radius: 3px;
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
