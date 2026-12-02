<script setup lang="ts">
import AppIcon from '@/components/icons/AppIcon.vue'
import BotaoExportarPng from '@/components/charts/BotaoExportarPng.vue'

// `exportavel` mostra o botão "Exportar PNG" (RF17); a tela trata o evento `exportar`.
defineProps<{ titulo: string; subtitulo?: string; exportavel?: boolean }>()
defineEmits<{ ampliar: []; exportar: [] }>()
</script>

<template>
  <section class="chart-card">
    <header class="chart-card__cabecalho">
      <div>
        <h2 class="chart-card__titulo">{{ titulo }}</h2>
        <p v-if="subtitulo" class="chart-card__subtitulo">{{ subtitulo }}</p>
      </div>
      <div class="chart-card__acoes">
        <BotaoExportarPng v-if="exportavel" @click="$emit('exportar')" />
        <button
          type="button"
          class="chart-card__ampliar"
          aria-label="Ampliar gráfico"
          @click="$emit('ampliar')"
        >
          <AppIcon name="expand" :size="16" />
        </button>
      </div>
    </header>
    <div class="chart-card__corpo">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.chart-card__cabecalho {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.chart-card__titulo {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 600;
  line-height: 38.4px;
  letter-spacing: -0.32px;
}

.chart-card__subtitulo {
  color: var(--color-text-muted);
  font-size: 16px;
  line-height: 25.6px;
}

.chart-card__acoes {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.chart-card__ampliar {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  background: var(--color-surface);
  color: var(--color-text);
}

.chart-card__corpo {
  position: relative;
  height: 340px;
}

@media (max-width: 600px) {
  .chart-card {
    gap: 16px;
    padding: 16px;
  }

  .chart-card__cabecalho {
    gap: 8px;
  }

  .chart-card__titulo {
    font-size: clamp(20px, 6vw, 26px);
    line-height: 1.2;
  }

  .chart-card__subtitulo {
    margin-top: 4px;
    font-size: 13px;
    line-height: 1.5;
  }

  .chart-card__corpo {
    height: 260px;
  }
}
</style>
