<script setup lang="ts">
import AppIcon from '@/components/icons/AppIcon.vue'

// Botão padrão de "Exportar Gráfico PNG" (RF17) usado nas telas do dashboard.
// Quem usa decide o que exportar no evento click.
withDefaults(defineProps<{ compacto?: boolean }>(), { compacto: false })
</script>

<template>
  <button
    type="button"
    class="botao-png"
    :class="{ 'botao-png--compacto': compacto }"
    :aria-label="compacto ? 'Exportar gráfico como PNG' : undefined"
    :title="compacto ? 'Exportar gráfico como PNG' : undefined"
  >
    <AppIcon name="download" :size="16" />
    <span v-if="!compacto">Exportar PNG</span>
  </button>
</template>

<style scoped>
.botao-png {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-primary, #1a3b16);
  background: #ffffff;
  border: 1px solid rgba(144, 150, 140, 0.4);
  border-radius: 9999px;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;
}

.botao-png:hover {
  background: rgba(26, 59, 22, 0.06);
  border-color: rgba(26, 59, 22, 0.4);
}

.botao-png:focus-visible {
  outline: 2px solid var(--color-primary, #1a3b16);
  outline-offset: 2px;
}

.botao-png--compacto {
  padding: 8px;
}
</style>
