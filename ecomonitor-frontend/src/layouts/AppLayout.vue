<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppRodape from '@/components/layout/AppRodape.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useTelaCheia } from '@/composables/useTelaCheia'

const route = useRoute()
const telaCheia = useTelaCheia()
// Telas com meta.larguraTotal (ex.: Modo Apresentação) cuidam do próprio espaçamento e fundo.
const larguraTotal = computed(() => route.meta.larguraTotal === true)
// Em tela cheia, o Modo Apresentação fica sem menu lateral e sem cabeçalho (RF20).
const semMenus = computed(() => larguraTotal.value && telaCheia.ativa.value)
</script>

<template>
  <div class="layout">
    <AppSidebar v-if="!semMenus" />
    <AppHeader v-if="!semMenus" />
    <main
      class="layout__conteudo"
      :class="{ 'layout__conteudo--total': larguraTotal, 'layout__conteudo--sem-menus': semMenus }"
    >

    <div class="layout__container">
      <RouterView v-slot="{ Component, route }">
        <Transition name="troca-pagina" mode="out-in">
          <component
            :is="Component"
            :key="route.path"
          />
        </Transition>
      </RouterView>
      <AppRodape v-if="!semMenus" :class="{ 'layout__rodape--total': larguraTotal }" />
    </div>

    </main>
  </div>
</template>

<style scoped>
.layout__conteudo {
  margin-left: var(--sidebar-width);
  min-height: 100vh;
  /* 64px do cabeçalho fixo + 48px de respiro, como no Figma */
  padding: calc(var(--header-height) + 48px) 48px 48px;
}

.layout__container {
  max-width: var(--content-max-width);
  margin: 0 auto;
}

.layout__conteudo--total {
  padding: var(--header-height) 0 0;
}

.layout__conteudo--total .layout__container {
  max-width: none;
  margin: 0;
}
.layout__conteudo--sem-menus {
  margin-left: 0;
  padding: 0;
}

.layout__rodape--total {
  margin: 0;
  padding: 16px 48px 24px;
}

@media (max-width: 980px) {
  .layout__conteudo:not(.layout__conteudo--total) {
    padding-right: 32px;
    padding-left: 32px;
  }
}

/* No celular o menu fica embaixo: o fim da página precisa de espaço para não ficar atrás dele */
@media (max-width: 760px) {
  .layout__conteudo:not(.layout__conteudo--total) {
    padding: calc(var(--header-height) + 16px) 16px calc(var(--barra-inferior) + 16px);
  }

  .layout__rodape--total {
    padding: 16px 16px calc(var(--barra-inferior) + 16px);
  }
}
</style>
