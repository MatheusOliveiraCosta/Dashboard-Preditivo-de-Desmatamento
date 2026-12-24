<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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

// Menu do celular: fecha ao trocar de tela, com Esc ou tocando fora.
const menuAberto = ref(false)
watch(() => route.path, () => (menuAberto.value = false))
watch(menuAberto, (aberto) => (document.body.style.overflow = aberto ? 'hidden' : ''))

const telaLarga = window.matchMedia('(min-width: 961px)')
const fecharMenu = () => (menuAberto.value = false)
const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && fecharMenu()
onMounted(() => {
  window.addEventListener('keydown', aoTeclar)
  telaLarga.addEventListener('change', fecharMenu) // ex.: girar o tablet
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', aoTeclar)
  telaLarga.removeEventListener('change', fecharMenu)
  document.body.style.overflow = ''
})
</script>

<template>
  <div class="layout">
    <AppSidebar v-if="!semMenus" :aberto="menuAberto" @fechar="fecharMenu" />
    <div v-if="menuAberto" class="layout__fundo" @click="fecharMenu" />
    <AppHeader v-if="!semMenus" :menu-aberto="menuAberto" @abrir-menu="menuAberto = true" />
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

.layout__fundo {
  position: fixed;
  inset: 0;
  background: rgba(13, 30, 18, 0.45);
  z-index: 30;
}

.layout__rodape--total {
  margin: 0;
  padding: 16px 48px 24px;
}

@media (max-width: 960px) {
  .layout__conteudo {
    margin-left: 0;
    padding: calc(var(--header-height) + 24px) 24px 32px;
  }

  .layout__conteudo--total {
    padding: var(--header-height) 0 0;
  }

  .layout__conteudo--sem-menus {
    padding: 0;
  }
}

@media (max-width: 640px) {
  .layout__conteudo:not(.layout__conteudo--total) {
    padding: calc(var(--header-height) + 16px) 16px 24px;
  }

  .layout__rodape--total {
    padding: 16px;
  }
}
</style>
