<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'
import ChartCard from '@/components/cards/ChartCard.vue'
import MapaDesmatamento from '@/components/maps/MapaDesmatamento.vue'
import InsightCard from '@/components/cards/InsightCard.vue'
import KpiCard from '@/components/cards/KpiCard.vue'
import HistoricoChart from '@/components/charts/HistoricoChart.vue'
import FilterBar from '@/components/filters/FilterBar.vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { useOverview } from '@/composables/useOverview'
import { useExportacaoStore } from '@/stores/exportacao'
import { baixarPng } from '@/utils/exportPng'

const { dados, kpi, serie, carregando, erro } = useOverview()
const exportacao = useExportacaoStore()

const numero = new Intl.NumberFormat('pt-BR')
const percentual = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
  signDisplay: 'exceptZero',
})

const anoInicial = computed(() => serie.value[0]?.ano)
const anoFinal = computed(() => serie.value[serie.value.length - 1]?.ano)

const subtitulo = computed(() =>
  anoInicial.value === undefined
    ? ''
    : anoInicial.value === anoFinal.value
      ? `Área desmatada (km²) em ${anoFinal.value}.`
      : `Evolução anual da área desmatada (km²) no período de ${anoInicial.value} a ${anoFinal.value}.`,
)

// Queda no desmatamento é a "boa notícia" (verde); alta fica em vermelho.
const tendenciaCrescente = computed(() => (kpi.value?.variacao_percentual ?? 0) > 0)

// Botão "Exportar PNG" do card do gráfico (RF17).
const graficoHistorico = ref<InstanceType<typeof HistoricoChart> | null>(null)
function exportarGrafico() {
  const imagem = graficoHistorico.value?.exportarPng()
  if (imagem) baixarPng(imagem, `desmatamento-historico-${anoInicial.value ?? ''}-${anoFinal.value ?? ''}`)
}

// O botão "Exportar Dados CSV" do cabeçalho baixa o que está na tela.
watchEffect(() => {
  exportacao.registrar('desmatamento-historico', [
    ['ano', 'area_desmatada_km2'],
    ...serie.value.map((ponto) => [ponto.ano, ponto.area_km2]),
  ])
})
onBeforeUnmount(() => exportacao.limpar())


const zoomAberto = ref(false)
const dialogZoom = ref<HTMLDialogElement | null>(null)

let overflowOriginal = ''

function abrirZoom() {
  const dialog = dialogZoom.value

  if (!dialog || dialog.open) return

  overflowOriginal = document.body.style.overflow

  dialog.showModal()
  document.body.style.overflow = 'hidden'
  zoomAberto.value = true
}

function fecharZoom() {
  dialogZoom.value?.close()
}

function aoFecharZoom() {
  zoomAberto.value = false
  document.body.style.overflow = overflowOriginal
}

onBeforeUnmount(() => {
  if (dialogZoom.value?.open) {
    dialogZoom.value.close()
    document.body.style.overflow = overflowOriginal
  }
})

</script>

<template>
  <div class="visao-geral">
    <p v-if="erro" class="visao-geral__erro" role="alert">{{ erro }}</p>

    <section class="visao-geral__kpis" aria-label="Indicadores" :aria-busy="carregando">
      <KpiCard :titulo="`Taxa (${kpi?.ano_referencia ?? '—'})`" icone="tree" brilho="verde" :carregando="carregando">
        <span>{{ kpi ? numero.format(kpi.area_desmatada_km2) : '—' }}</span>
        <span class="visao-geral__unidade">km²</span>
      </KpiCard>

      <KpiCard titulo="Bioma crítico" icone="mountain" brilho="marrom" :carregando="carregando">
        <span>{{ dados?.bioma_critico ?? '—' }}</span>
      </KpiCard>

      <KpiCard
        titulo="Tendência interanual"
        :icone="tendenciaCrescente ? 'trending-up' : 'trending-down'"
        brilho="verde-forte"
        :carregando="carregando"
      >
        <span
          class="visao-geral__tendencia"
          :class="{ 'visao-geral__tendencia--alta': tendenciaCrescente }"
        >
          <AppIcon
            v-if="kpi?.variacao_percentual != null"
            :name="tendenciaCrescente ? 'trending-up' : 'trending-down'"
            :size="28"
          />
          {{
            kpi?.variacao_percentual != null
              ? `${percentual.format(kpi.variacao_percentual)}%`
              : '—'
          }}
        </span>
      </KpiCard>
    </section>

    <FilterBar :ano-inicial="anoInicial" :ano-final="anoFinal" />

    <ChartCard
      titulo="Histórico de Desmatamento"
      :subtitulo="subtitulo"
      exportavel
      @exportar="exportarGrafico"
      @ampliar="abrirZoom"
    >
      <HistoricoChart
        ref="graficoHistorico"
        :serie="serie"
      />
    </ChartCard>

    <section class="visao-geral__detalhes">
      <MapaDesmatamento
        :area-km2="serie[serie.length - 1]?.area_km2 ?? null"
        :ano="anoFinal ?? null"
        :carregando="carregando"
      />
      <InsightCard
        titulo="Análise do período"
        :texto="dados?.insight ?? ''"
      />
    </section>
  </div>

  
<Teleport to="body">
  <dialog
    ref="dialogZoom"
    class="visao-geral__zoom"
    aria-labelledby="titulo-grafico-ampliado"
    @click.self="fecharZoom"
    @close="aoFecharZoom"
  >
    <header class="visao-geral__zoom-cabecalho">
      <div>
        <h2 id="titulo-grafico-ampliado">
          Histórico de Desmatamento
        </h2>
        <p>{{ subtitulo }}</p>
      </div>

      <button
        type="button"
        class="visao-geral__zoom-fechar"
        aria-label="Fechar gráfico ampliado"
        @click="fecharZoom"
      >
        <span aria-hidden="true" class="visao-geral__zoom-icone-fechar">×</span>
      </button>
    </header>

    <div class="visao-geral__zoom-grafico">
      <HistoricoChart
        v-if="zoomAberto"
        :serie="serie"
      />
    </div>
  </dialog>
</Teleport>

</template>

<style scoped>
.visao-geral {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.visao-geral__kpis {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 24px;
}

.visao-geral__unidade {
  font-size: 24px;
  font-weight: 600;
  line-height: 31.2px;
  letter-spacing: 0;
}

.visao-geral__tendencia {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--color-primary);
}

.visao-geral__tendencia--alta {
  color: var(--color-danger);
}

.visao-geral__detalhes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 24px;
  align-items: start;
}

.visao-geral__erro {
  padding: 12px 16px;
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-sm);
  color: var(--color-danger);
}


/* Janela ampliada */
.visao-geral__zoom {
  width: min(1250px, 94vw);
  max-width: none;
  max-height: 90dvh;
  padding: 28px;
  border: 1px solid var(--color-border);
  border-radius: 20px;
  background: var(--color-card);
  color: var(--color-text);
  box-shadow: 0 30px 100px rgba(0, 0, 0, 0.22);
}

/* Fundo escurecido e desfocado */
.visao-geral__zoom::backdrop {
  background: rgba(13, 30, 18, 0.45);
  backdrop-filter: blur(9px);
  -webkit-backdrop-filter: blur(9px);
}

/* Cabeçalho do modal */
.visao-geral__zoom-cabecalho {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}

.visao-geral__zoom-cabecalho h2 {
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 8px;
}

.visao-geral__zoom-cabecalho p {
  color: var(--color-text-muted);
  font-size: 15px;
}

/* Botão de fechar */
.visao-geral__zoom-fechar {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  transition:
    background 0.2s ease,
    transform 0.2s ease;
}

.visao-geral__zoom-fechar:hover {
  background: #e5ebe1;
  transform: rotate(90deg);
}

.visao-geral__zoom-fechar:focus-visible {
  outline: 2px solid #245c2c;
  outline-offset: 3px;
}

/* Área do gráfico ampliado */
.visao-geral__zoom-grafico {
  position: relative;
  width: 100%;
  height: min(65dvh, 620px);
  min-height: 300px;
}

/* Responsividade */
@media (max-width: 640px) {
  .visao-geral,
  .visao-geral__kpis,
  .visao-geral__detalhes {
    gap: 16px;
  }

  .visao-geral__zoom {
    width: 96vw;
    padding: 16px;
  }

  .visao-geral__zoom-cabecalho h2 {
    font-size: 21px;
  }

  .visao-geral__zoom-grafico {
    height: 55dvh;
    min-height: 220px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .visao-geral__zoom-fechar {
    transition: none;
  }

  .visao-geral__zoom-fechar:hover {
    transform: none;
  }
}

.visao-geral__zoom-icone-fechar {
  font-size: 28px;
  font-weight: 400;
  line-height: 1;
}
</style>
