<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'

// Pop-up mostrado quando o estado escolhido não tem dados de desmatamento.
// Usa o <dialog> nativo do navegador: fecha com Esc e mantém o foco dentro dele.
const props = defineProps<{ aberto: boolean; estado: string }>()
const emit = defineEmits<{ fechar: []; verBiomas: [] }>()

const dialogo = ref<HTMLDialogElement | null>(null)

watch(
  () => props.aberto,
  (aberto) => {
    const el = dialogo.value
    if (!el) return
    if (aberto && !el.open) el.showModal()
    else if (!aberto && el.open) el.close()
  },
)

// Clique no fundo escurecido (fora da caixa) também fecha.
function aoClicarFundo(evento: MouseEvent) {
  if (evento.target === dialogo.value) emit('fechar')
}
</script>

<template>
  <dialog
    ref="dialogo"
    class="aviso"
    aria-labelledby="aviso-titulo"
    @close="emit('fechar')"
    @click="aoClicarFundo"
  >
    <div class="aviso__caixa">
      <span class="aviso__icone" aria-hidden="true">
        <AppIcon name="map-pin" :size="22" />
      </span>
      <h2 id="aviso-titulo" class="aviso__titulo">Sem dados por estado para {{ estado }}</h2>
      <p class="aviso__texto">
        Os dados de desmatamento por estado vêm do PRODES/INPE, que acompanha apenas os 9
        estados da Amazônia Legal.
      </p>
      <p class="aviso__texto">
        Isso não significa que não haja desmatamento em {{ estado }}: os dados dessa região
        aparecem por <strong>bioma</strong> (Mata Atlântica, Cerrado, Caatinga, Pampa ou
        Pantanal).
      </p>
      <div class="aviso__acoes">
        <button type="button" class="aviso__botao" @click="emit('fechar')">Entendi</button>
        <button
          type="button"
          class="aviso__botao aviso__botao--principal"
          autofocus
          @click="emit('verBiomas')"
        >
          Ver por bioma
        </button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.aviso {
  max-width: 460px;
  width: calc(100% - 32px);
  padding: 0;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--color-card);
  color: var(--color-text);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

.aviso::backdrop {
  background: rgba(25, 28, 26, 0.45);
}

.aviso__caixa {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 28px;
}

.aviso__icone {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  background: var(--color-nav-active);
  color: var(--color-primary);
}

.aviso__titulo {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  line-height: 28px;
}

.aviso__texto {
  color: var(--color-text-muted);
  font-size: 15px;
  line-height: 23px;
}

.aviso__acoes {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

.aviso__botao {
  padding: 10px 18px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #ffffff;
  color: var(--color-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.aviso__botao--principal {
  border-color: var(--color-action);
  background: var(--color-action);
  color: #ffffff;
}

.aviso__botao:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
