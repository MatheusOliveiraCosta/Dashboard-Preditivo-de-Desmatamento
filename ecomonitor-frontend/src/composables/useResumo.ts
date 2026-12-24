import { onMounted, shallowRef } from 'vue'
import { FONTE } from '@/api/client'
import { lerResumo } from '@/api/estatico'
import type { Resumo } from '@/types/api'

/** Datas da atualização e valores do mapa. Fica null fora do modo estático ou se falhar. */
export function useResumo() {
  const resumo = shallowRef<Resumo | null>(null)
  onMounted(async () => {
    if (FONTE !== 'estatico') return
    resumo.value = await lerResumo().catch(() => null)
  })
  return resumo
}
