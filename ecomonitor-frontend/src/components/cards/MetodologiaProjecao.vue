<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  INTRODUCAO_METODOLOGIA,
  METODOLOGIA_PROJECAO,
  TITULO_METODOLOGIA,
} from '@/content/metodologiaProjecao'

// Pop-up com a explicação do cálculo da projeção (botão "Explorar Metodologia").
// Usa o <dialog> nativo, como o AvisoSemDados: fecha com Esc, mantém o foco dentro dele
// e devolve o foco ao botão que o abriu.
const props = defineProps<{ aberto: boolean }>()
const emit = defineEmits<{ fechar: [] }>()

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
    class="metodologia"
    aria-labelledby="metodologia-titulo"
    @close="emit('fechar')"
    @click="aoClicarFundo"
  >
    <header class="metodologia__topo">
      <h2 id="metodologia-titulo" class="metodologia__titulo">{{ TITULO_METODOLOGIA }}</h2>
      <button type="button" class="metodologia__fechar" autofocus @click="emit('fechar')">
        Fechar
      </button>
    </header>

    <div class="metodologia__corpo">
      <p class="metodologia__intro">{{ INTRODUCAO_METODOLOGIA }}</p>

      <section v-for="secao in METODOLOGIA_PROJECAO" :key="secao.titulo" class="metodologia__secao">
        <h3 class="metodologia__subtitulo">{{ secao.titulo }}</h3>
        <p v-for="paragrafo in secao.paragrafos" :key="paragrafo" class="metodologia__texto">
          {{ paragrafo }}
        </p>
        <ul v-if="secao.itens" class="metodologia__lista">
          <li v-for="item in secao.itens" :key="item" class="metodologia__texto">{{ item }}</li>
        </ul>
      </section>
    </div>
  </dialog>
</template>

<style scoped>
.metodologia {
  width: calc(100% - 32px);
  max-width: 680px;
  max-height: calc(100vh - 64px);
  padding: 0;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--color-card);
  color: var(--color-text);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  overflow-y: auto;
}

.metodologia::backdrop {
  background: rgba(25, 28, 26, 0.45);
}

/* O cabeçalho fica fixo no topo para o botão "Fechar" estar sempre à vista ao rolar. */
.metodologia__topo {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 28px;
  background: var(--color-card);
  border-bottom: 1px solid var(--color-border);
}

.metodologia__titulo {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  line-height: 28px;
}

.metodologia__fechar {
  flex: none;
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #ffffff;
  color: var(--color-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.metodologia__fechar:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.metodologia__corpo {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px 28px 28px;
}

.metodologia__intro {
  color: var(--color-text);
  font-size: 16px;
  font-weight: 500;
  line-height: 25px;
}

.metodologia__secao {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metodologia__subtitulo {
  color: var(--color-primary);
  font-size: 15px;
  font-weight: 700;
  line-height: 21px;
}

.metodologia__texto {
  color: var(--color-text-muted);
  font-size: 15px;
  line-height: 23px;
}

.metodologia__lista {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-left: 20px;
  list-style: disc;
}
</style>
