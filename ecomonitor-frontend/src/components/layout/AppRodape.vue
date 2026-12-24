<script setup lang="ts">
import { computed } from 'vue'
import { useResumo } from '@/composables/useResumo'

const resumo = useResumo()

const verificado = computed(() =>
  resumo.value ? new Date(resumo.value.verificado_em).toLocaleDateString('pt-BR') : null,
)
</script>

<template>
  <footer class="rodape">
    <p>
      Fontes:
      <a href="https://terrabrasilis.dpi.inpe.br/" target="_blank" rel="noopener">PRODES/INPE</a> e
      <a href="https://portal.inmet.gov.br/dadoshistoricos" target="_blank" rel="noopener">INMET</a>.
    </p>
    <p v-if="resumo">
      Dados completos até {{ resumo.ano_desmatamento }}. Última verificação em {{ verificado }}.
    </p>
  </footer>
</template>

<style scoped>
.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 24px;
  margin-top: 40px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
  font-size: 13px;
  color: var(--color-text-muted);
}

.rodape a {
  color: var(--color-primary);
}
</style>
