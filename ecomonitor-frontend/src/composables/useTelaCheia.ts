import { readonly, ref } from 'vue'

// Tela cheia do navegador (Fullscreen API), usada pelo Modo Apresentação (RF20).
// O estado é compartilhado: o layout esconde menu e cabeçalho enquanto ela estiver ativa.
const ativa = ref(false)
let ouvindo = false

function sincronizar() {
  ativa.value = document.fullscreenElement !== null
}

export function useTelaCheia() {
  if (!ouvindo && typeof document !== 'undefined') {
    // O usuário também pode sair com Esc; o evento mantém o estado certo nesse caso.
    document.addEventListener('fullscreenchange', sincronizar)
    ouvindo = true
    sincronizar()
  }

  const suportada = typeof document !== 'undefined' && document.fullscreenEnabled

  async function entrar() {
    if (!suportada || document.fullscreenElement) return
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      // O navegador pode recusar (ex.: sem interação do usuário); a tela segue normal.
    }
  }

  async function sair() {
    if (!document.fullscreenElement) return
    try {
      await document.exitFullscreen()
    } catch {
      // Já saiu por outro caminho.
    }
  }

  function alternar() {
    return ativa.value ? sair() : entrar()
  }

  return { ativa: readonly(ativa), suportada, entrar, sair, alternar }
}
