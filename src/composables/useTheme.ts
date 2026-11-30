import { computed, ref, watchEffect } from 'vue'
import { useProgress } from './useProgress'

export type ResolvedTheme = 'light' | 'dark'

const systemDark = ref(false)
let initialized = false

/** Liga o tema ao <html> e acompanha a preferência do sistema. Chamar uma vez antes de montar o app. */
export function initTheme(): void {
  if (initialized) return
  initialized = true

  const query = window.matchMedia('(prefers-color-scheme: dark)')
  systemDark.value = query.matches
  query.addEventListener('change', (event) => {
    systemDark.value = event.matches
  })

  const { state } = useProgress()
  watchEffect(() => {
    const resolved = state.theme ?? (systemDark.value ? 'dark' : 'light')
    document.documentElement.dataset.theme = resolved
  })
}

export function useTheme() {
  const progress = useProgress()
  const effective = computed<ResolvedTheme>(() => progress.state.theme ?? (systemDark.value ? 'dark' : 'light'))

  function toggle(): void {
    progress.setTheme(effective.value === 'dark' ? 'light' : 'dark')
  }

  return { effective, toggle }
}
