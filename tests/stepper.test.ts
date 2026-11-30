import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { useStepper } from '../src/composables/useStepper'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useStepper', () => {
  it('avança e volta sem sair dos limites', () => {
    const stepper = useStepper(ref(['a', 'b', 'c']))
    stepper.prev()
    expect(stepper.index.value).toBe(0)
    stepper.next()
    stepper.next()
    stepper.next()
    expect(stepper.index.value).toBe(2)
    expect(stepper.current.value).toBe('c')
    expect(stepper.atEnd.value).toBe(true)
    stepper.prev()
    expect(stepper.index.value).toBe(1)
  })

  it('reproduz um passo por intervalo e para no último', () => {
    const stepper = useStepper(ref([1, 2, 3]))
    stepper.play()
    expect(stepper.playing.value).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(stepper.index.value).toBe(1)
    vi.advanceTimersByTime(1000)
    expect(stepper.index.value).toBe(2)
    expect(stepper.playing.value).toBe(false)
  })

  it('respeita a velocidade escolhida', async () => {
    const stepper = useStepper(ref([1, 2, 3, 4, 5]))
    stepper.speed.value = 2
    stepper.play()
    vi.advanceTimersByTime(1000)
    expect(stepper.index.value).toBe(2)
  })

  it('pausa ao avançar manualmente', () => {
    const stepper = useStepper(ref([1, 2, 3]))
    stepper.play()
    stepper.next()
    expect(stepper.playing.value).toBe(false)
    vi.advanceTimersByTime(5000)
    expect(stepper.index.value).toBe(1)
  })

  it('recomeça do início ao reproduzir no final', () => {
    const stepper = useStepper(ref([1, 2]))
    stepper.next()
    stepper.play()
    expect(stepper.index.value).toBe(0)
    expect(stepper.playing.value).toBe(true)
  })

  it('volta ao início quando os passos mudam', async () => {
    const steps = ref([1, 2, 3])
    const stepper = useStepper(steps)
    stepper.next()
    stepper.play()
    steps.value = [9, 8]
    await nextTick()
    expect(stepper.index.value).toBe(0)
    expect(stepper.playing.value).toBe(false)
  })

  it('não reproduz quando não há passos', () => {
    const stepper = useStepper(ref<number[]>([]))
    stepper.play()
    expect(stepper.playing.value).toBe(false)
  })
})
