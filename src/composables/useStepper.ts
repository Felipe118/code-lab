import { computed, getCurrentInstance, onBeforeUnmount, ref, watch, type Ref } from 'vue'

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * Controle de reprodução passo a passo para visualizações.
 * O algoritmo gera todos os passos antes (função pura); aqui só se navega entre eles.
 * Com movimento reduzido, `canAutoplay` é falso e só o avanço manual funciona.
 */
export function useStepper<S>(steps: Ref<readonly S[]>, options: { initialSpeed?: number } = {}) {
  const index = ref(0)
  const playing = ref(false)
  const speed = ref(options.initialSpeed ?? 1)
  const canAutoplay = !prefersReducedMotion()

  const current = computed<S | undefined>(() => steps.value[index.value])
  const total = computed(() => steps.value.length)
  const atEnd = computed(() => index.value >= steps.value.length - 1)

  let timer: ReturnType<typeof setInterval> | null = null

  function clearTimer(): void {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }

  function pause(): void {
    playing.value = false
    clearTimer()
  }

  function schedule(): void {
    clearTimer()
    timer = setInterval(() => {
      if (atEnd.value) {
        pause()
        return
      }
      index.value += 1
      if (atEnd.value) pause()
    }, 1000 / speed.value)
  }

  function play(): void {
    if (!canAutoplay || steps.value.length === 0) return
    if (atEnd.value) index.value = 0
    playing.value = true
    schedule()
  }

  function next(): void {
    pause()
    if (!atEnd.value) index.value += 1
  }

  function prev(): void {
    pause()
    if (index.value > 0) index.value -= 1
  }

  function reset(): void {
    pause()
    index.value = 0
  }

  /** Vai direto a um passo (limitado ao intervalo válido). Útil para mostrar o resultado de uma operação nova. */
  function goTo(target: number): void {
    pause()
    index.value = Math.max(0, Math.min(target, steps.value.length - 1))
  }

  watch(speed, () => {
    if (playing.value) schedule()
  })
  watch(steps, reset)

  if (getCurrentInstance()) onBeforeUnmount(clearTimer)

  return { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset, goTo }
}
