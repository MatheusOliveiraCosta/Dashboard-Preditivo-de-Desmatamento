<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'
import MapaDesmatamento from '@/components/maps/MapaDesmatamento.vue'
import IndicadorCard from '@/components/cards/IndicadorCard.vue'
import PainelExplicativo from '@/components/cards/PainelExplicativo.vue'
import CorrelacaoChart from '@/components/charts/CorrelacaoChart.vue'
import BotaoExportarPng from '@/components/charts/BotaoExportarPng.vue'
import { baixarPng } from '@/utils/exportPng'
import LegendaGrafico, { type ItemLegenda } from '@/components/charts/LegendaGrafico.vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { useCorrelacaoClimatica } from '@/composables/useCorrelacaoClimatica'
import { DINAMICA_CLIMATICA } from '@/content/dinamicaClimatica'
import { useExportacaoStore } from '@/stores/exportacao'
import FilterBar from '@/components/filters/FilterBar.vue'

const { dados, serie, anoInicial, anoFinal, erro, carregando } = useCorrelacaoClimatica()
const exportacao = useExportacaoStore()

const comSinal = (casas: number) =>
  new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
    signDisplay: 'exceptZero',
  })
const pct = comSinal(1)
const graus = comSinal(1)
const milimetros = comSinal(0)

const legenda: ItemLegenda[] = [
  { rotulo: 'Desmatamento (km²)', estilo: 'linha', cor: '#93000a' },
  { rotulo: 'Temperatura (°C)', estilo: 'tracejado', cor: '#b45309' },
  { rotulo: 'Precipitação (mm)', estilo: 'quadrado', cor: '#2d5a27' },
]

const indicadores = computed(() => dados.value?.indicadores ?? null)


const formatarGrafico = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 2,
  }).format(valor)

const barrasAnuais = computed(() => {
  const ponto = serie.value[0]
  if (!ponto) return []

  const itens = [
    {
      nome: 'Desmatamento',
      valor: ponto.area_km2,
      unidade: 'km²',
      cor: '#93000a',
    },
    {
      nome: 'Temperatura média',
      valor: ponto.temperatura_media_c,
      unidade: '°C',
      cor: '#b45309',
    },
    {
      nome: 'Precipitação',
      valor: ponto.precipitacao_mm,
      unidade: 'mm',
      cor: '#2d5a27',
    },
  ]

  return itens.map((item) => {
    const valor = Number.isFinite(item.valor)
      ? Math.max(0, item.valor)
      : 0

    const grandeza = valor > 0
      ? 10 ** Math.floor(Math.log10(valor))
      : 1

    const limite = valor > 0
      ? Math.ceil(valor / grandeza) * grandeza
      : 1

    return {
      ...item,
      valor,
      limite,
      largura: (valor / limite) * 100,
    }
  })
})


const periodo = computed(() =>
  anoInicial.value === undefined ? '—' : `${anoInicial.value} - ${anoFinal.value}`,
)
const tituloDeficit = computed(() =>
  (indicadores.value?.deficit_hidrico_mm ?? 0) < 0 ? 'Déficit Hídrico' : 'Excedente Hídrico',
)
const supressaoEmAlta = computed(() => (indicadores.value?.taxa_supressao_pct ?? 0) > 0)


// Com poucos pontos, uma correlação alta pode ser só coincidência.
const MINIMO_DE_ANOS = 10
const poucosAnos = computed(
  () => serie.value.length >= 2 && serie.value.length < MINIMO_DE_ANOS,
)

const apenasUmAno = computed(() => serie.value.length === 1)

const numeroAbsoluto = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

// Card de temperatura
const tituloTemperatura = computed(() =>
  apenasUmAno.value ? 'Temperatura Média' : 'Anomalia Térmica'
)

const valorTemperatura = computed(() => {
  const ponto = serie.value[0]

  if (apenasUmAno.value && ponto) {
    return `${numeroAbsoluto.format(ponto.temperatura_media_c)}°C`
  }

  const anomalia = indicadores.value?.anomalia_termica_c

  return anomalia == null
    ? '—'
    : `${graus.format(anomalia)}°C`
})

const descricaoTemperatura = computed(() =>
  apenasUmAno.value
    ? `Temperatura média registrada em ${anoFinal.value}.`
    : `Desvio da temperatura de ${anoFinal.value ?? '—'} em relação à média do período.`
)

// Card de precipitação
const tituloPrecipitacao = computed(() =>
  apenasUmAno.value ? 'Precipitação' : tituloDeficit.value
)

const valorPrecipitacao = computed(() => {
  const ponto = serie.value[0]

  if (apenasUmAno.value && ponto) {
    return `${numeroAbsoluto.format(ponto.precipitacao_mm)} mm`
  }

  const diferenca = indicadores.value?.deficit_hidrico_mm

  return diferenca == null
    ? '—'
    : `${milimetros.format(diferenca)} mm`
})

const descricaoPrecipitacao = computed(() =>
  apenasUmAno.value
    ? `Precipitação registrada em ${anoFinal.value}.`
    : `Diferença da precipitação de ${anoFinal.value ?? '—'} em relação à média do período.`
)

const descricaoSupressao = computed(() =>
  serie.value.length < 2
    ? 'São necessários pelo menos dois anos para calcular a variação anual.'
    : 'Variação média anual do desmatamento no período.'
)


// Botão "Exportar PNG" do gráfico de correlação (RF17).
// Só aparece com 2+ anos: com um ano só a tela mostra barras em HTML, não um gráfico.
const graficoCorrelacao = ref<InstanceType<typeof CorrelacaoChart> | null>(null)
function exportarGrafico() {
  const imagem = graficoCorrelacao.value?.exportarPng()
  if (imagem) {
    baixarPng(imagem, `correlacao-climatica-${anoInicial.value ?? ''}-${anoFinal.value ?? ''}`)
  }
}

// O botão "Exportar Dados CSV" do cabeçalho baixa o que está na tela.
watchEffect(() => {
  exportacao.registrar('correlacao-climatica', [
    ['ano', 'area_desmatada_km2', 'temperatura_media_c', 'precipitacao_total_mm'],
    ...serie.value.map((p) => [p.ano, p.area_km2, p.temperatura_media_c, p.precipitacao_mm]),
  ])
})
onBeforeUnmount(() => exportacao.limpar())

async function baixarRelatorioClimatico() {
  if (serie.value.length === 0) return

  try {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF()

    let y = 20

    function escrever(texto: string, tamanho = 11) {
      pdf.setFontSize(tamanho)

      const linhas = pdf.splitTextToSize(texto, 180) as string[]

      for (const linha of linhas) {
        if (y > 275) {
          pdf.addPage()
          y = 20
        }

        pdf.text(linha, 15, y)
        y += tamanho * 0.5 + 2
      }

      y += 5
    }

    pdf.setFont('helvetica', 'bold')
    escrever('EcoMonitor', 20)
    escrever('Relatorio de Correlacao Climatica', 15)

    pdf.setFont('helvetica', 'normal')

    escrever(`Periodo: ${periodo.value}`)
    escrever(
      `Data de emissao: ${new Date().toLocaleDateString('pt-BR')}`
    )

    escrever('Indicadores ambientais', 14)

    for (const ponto of serie.value) {
      escrever(`Ano: ${ponto.ano}`)

      escrever(
        `Desmatamento: ${formatarGrafico(ponto.area_km2)} km2`
      )

      escrever(
        `Temperatura media: ${formatarGrafico(ponto.temperatura_media_c)} graus Celsius`
      )

      escrever(
        `Precipitacao: ${formatarGrafico(ponto.precipitacao_mm)} mm`
      )
    }

    if (dados.value?.insight) {
      escrever('Analise dos dados', 14)
      escrever(dados.value.insight)
    }

    escrever('Observacao metodologica', 14)

    escrever(
      'Quando existe apenas um ano de dados, nao e possivel ' +
      'estabelecer uma correlacao temporal confiavel. ' +
      'Os valores apresentados correspondem aos registros disponiveis.'
    )

    pdf.save('ecomonitor-correlacao-climatica.pdf')
  } catch (erro) {
    console.error('Erro ao gerar relatório climático:', erro)
    window.alert('Não foi possível gerar o relatório.')
  }
}
</script>

<template>
  <div class="correlacao">
    <p v-if="erro" class="correlacao__erro" role="alert">{{ erro }}</p>

    <header class="correlacao__topo">
      <div class="correlacao__titulos">
        <h1 class="correlacao__titulo">Correlação Climática &amp; Vulnerabilidade Florestal</h1>
        <p class="correlacao__lide">
          {{
            dados?.insight ??
            'Compare a evolução do desmatamento com a temperatura média e a precipitação ao longo do tempo.'
          }}
        </p>
      </div>

      <div class="correlacao__acoes">
        <div class="correlacao__periodo">
          <span class="correlacao__periodo-rotulo">Período</span>
          <strong class="correlacao__periodo-valor">{{ periodo }}</strong>
        </div>
        <button
          type="button"
          class="correlacao__relatorio"
          :disabled="carregando || serie.length === 0"
          @click="baixarRelatorioClimatico"
        >
          <AppIcon name="download" :size="16" />
          Baixar Relatório
        </button>
      </div>
    </header>

    <FilterBar
      :ano-inicial="anoInicial"
      :ano-final="anoFinal"
    />


    <p v-if="poucosAnos" class="correlacao__aviso" role="note">
      <strong>Leia com cuidado:</strong> são poucos anos de dados ({{ serie.length }}). Isso não
      basta para concluir que o clima e o desmatamento estão ligados.
    </p>

    <div class="correlacao__grade" :aria-busy="carregando">
      <div class="correlacao__principal">
        <section class="correlacao__grafico" aria-label="Desmatamento, temperatura e precipitação">
          <BotaoExportarPng
            v-if="serie.length >= 2"
            class="correlacao__exportar-png"
            compacto
            @click="exportarGrafico"
          />
          <div class="correlacao__legenda">
            <LegendaGrafico :itens="legenda" />
          </div>

          <div class="correlacao__canvas">

            <!-- Gráfico original, quando existem vários anos -->
            <CorrelacaoChart
              v-if="serie.length >= 2"
              ref="graficoCorrelacao"
              :serie="serie"
            />

            <!-- Gráfico de barras para um único ano -->
            <div
              v-else-if="serie.length === 1"
              class="correlacao__barras"
            >
              <h3>Indicadores ambientais — {{ serie[0]?.ano }}</h3>

              <div
                v-for="barra in barrasAnuais"
                :key="barra.nome"
                class="correlacao__barra"
              >
                <div class="correlacao__barra-titulo">
                  <strong>{{ barra.nome }}</strong>
                  <span>
                    {{ formatarGrafico(barra.valor) }}
                    {{ barra.unidade }}
                  </span>
                </div>

                <div class="correlacao__trilho">
                  <div
                    class="correlacao__preenchimento"
                    :style="{
                      width: `${barra.largura}%`,
                      backgroundColor: barra.cor,
                    }"
                  ></div>
                </div>

                <div class="correlacao__escala">
                  <span>0</span>
                  <span>
                    {{ formatarGrafico(barra.limite) }}
                    {{ barra.unidade }}
                  </span>
                </div>
              </div>

              <p class="correlacao__observacao">
                Cada indicador utiliza uma escala própria.
                Para visualizar a evolução temporal, são
                necessários dados de mais de um ano.
              </p>
            </div>

            <p v-else class="correlacao__sem-dados">
              Nenhum dado disponível para os filtros selecionados.
            </p>

          </div>

        </section>

        <section class="correlacao__indicadores" aria-label="Indicadores do período">
          <IndicadorCard
            titulo="Supressão"
            icone="tree"
            :valor="
              indicadores?.taxa_supressao_pct != null
                ? `${pct.format(indicadores.taxa_supressao_pct)}%`
                : '—'
            "
            :descricao="descricaoSupressao"
            :cor-valor="supressaoEmAlta ? '#93000a' : '#1e3b1a'"
            :cor-brilho="
              supressaoEmAlta
                ? 'rgba(147, 0, 10, 0.2)'
                : 'rgba(30, 59, 26, 0.1)'
            "
          />

          <IndicadorCard
            :titulo="tituloTemperatura"
            icone="thermometer"
            :valor="valorTemperatura"
            :descricao="descricaoTemperatura"
            cor-valor="#b45309"
            cor-brilho="rgba(180, 83, 9, 0.1)"
          />

          <IndicadorCard
            :titulo="tituloPrecipitacao"
            icone="cloud-rain"
            :valor="valorPrecipitacao"
            :descricao="descricaoPrecipitacao"
            cor-valor="#1e3b1a"
            cor-brilho="rgba(30, 59, 26, 0.1)"
          />
        </section>
      </div>

      <div class="correlacao__lateral">
        <PainelExplicativo titulo="Dinâmica Climática" :secoes="DINAMICA_CLIMATICA" />
        <MapaDesmatamento
          compacto
          :area-km2="serie[serie.length - 1]?.area_km2 ?? null"
          :ano="anoFinal ?? null"
          :carregando="carregando"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>


.correlacao__barras {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  height: 100%;
  padding: 20px;
}

.correlacao__barras h3 {
  font-size: 20px;
  font-weight: 700;
  color: #1e3b1a;
}

.correlacao__barra {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.correlacao__barra-titulo,
.correlacao__escala {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.correlacao__barra-titulo {
  font-size: 15px;
  color: #1e3b1a;
}

.correlacao__trilho {
  height: 20px;
  overflow: hidden;
  border-radius: 6px;
  background: #e1e4df;
}

.correlacao__preenchimento {
  height: 100%;
  border-radius: 6px;
  transition: width 0.3s ease;
}

.correlacao__escala {
  color: #575f53;
  font-size: 12px;
}

.correlacao__observacao,
.correlacao__sem-dados {
  color: #575f53;
  font-size: 13px;
  line-height: 1.5;
}

.correlacao__sem-dados {
  padding: 32px;
  text-align: center;
}


.correlacao {
  display: flex;
  flex-direction: column;
  gap: 48px;
}

.correlacao__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}

.correlacao__titulos {
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1 1 480px;
  max-width: 768px;
}

.correlacao__titulo {
  font-family: var(--font-display);
  font-size: 40px;
  font-weight: 700;
  line-height: 46px;
  letter-spacing: -1.2px;
  color: #111312;
}

.correlacao__lide {
  max-width: 672px;
  font-size: 18px;
  font-weight: 500;
  line-height: 28.8px;
  color: #2b3028;
}

.correlacao__acoes {
  display: flex;
  align-items: center;
  gap: 24px;
}

.correlacao__periodo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 11px 21px;
  background: #e1e4df;
  border: 1px solid rgba(144, 150, 140, 0.5);
  border-radius: var(--radius-sm);
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.05));
  white-space: nowrap;
}

.correlacao__periodo-rotulo {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #2b3028;
}

.correlacao__periodo-valor {
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 700;
  color: #0f300c;
}

.correlacao__relatorio {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 16px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-action);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.correlacao__relatorio:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.correlacao__aviso {
  padding: 12px 16px;
  border: 1px solid #e3b27a;
  border-radius: var(--radius-sm);
  background: #fdf3e4;
  color: #5c3208;
  font-size: 15px;
  line-height: 23px;
}

.correlacao__grade {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
  align-items: start;
}

.correlacao__principal {
  grid-column: span 9;
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}

.correlacao__lateral {
  grid-column: span 3;
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}

.correlacao__grafico {
  position: relative;
  padding: 57px 24px 24px;
  background: var(--color-card);
  border: 1px solid rgba(144, 150, 140, 0.3);
  border-radius: var(--radius-lg);
  box-shadow:
    0 10px 15px -3px rgba(0, 0, 0, 0.1),
    0 4px 6px -4px rgba(0, 0, 0, 0.1);
}

.correlacao__exportar-png {
  position: absolute;
  top: 16px;
  left: 24px;
  z-index: 1;
}

.correlacao__legenda {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1;
  max-width: calc(100% - 48px);
}

.correlacao__canvas {
  position: relative;
  height: 460px;
}

.correlacao__indicadores {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
}

.correlacao__erro {
  padding: 12px 16px;
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-sm);
  color: var(--color-danger);
}

@media (max-width: 1180px) {
  .correlacao__principal,
  .correlacao__lateral {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .correlacao {
    gap: 24px;
  }

  .correlacao__titulos {
    flex-basis: 100%;
    gap: 12px;
  }

  .correlacao__titulo {
    font-size: 28px;
    line-height: 34px;
    letter-spacing: -0.5px;
  }

  .correlacao__lide {
    font-size: 16px;
    line-height: 25px;
  }

  .correlacao__acoes {
    width: 100%;
    gap: 12px;
  }

  .correlacao__relatorio {
    flex: 1;
    min-height: 44px;
  }

  /* a legenda sai de cima do gráfico e ocupa a própria linha */
  .correlacao__grafico {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
  }

  .correlacao__legenda {
    position: static;
    max-width: none;
    padding-right: 48px;
  }

  .correlacao__exportar-png {
    left: auto;
    right: 16px;
  }

  .correlacao__canvas {
    height: 340px;
  }

  .correlacao__barras {
    padding: 0;
  }

  .correlacao__indicadores {
    gap: 12px;
  }
}
</style>
