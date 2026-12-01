import { describe, expect, it } from 'vitest'
import { average, schedulerMetrics, schedulerSteps, type Proc } from '../src/lib/arquitetura/scheduler'

const lessonProcs: Proc[] = [
  { name: 'A', arrival: 0, burst: 5 },
  { name: 'B', arrival: 0, burst: 3 },
  { name: 'C', arrival: 0, burst: 1 },
]

describe('schedulerSteps', () => {
  it('round robin com quantum 2 reproduz o exemplo da lição (C=5, B=8, A=9)', () => {
    const last = schedulerSteps(lessonProcs, 'rr', 2).at(-1)
    expect(last?.completion).toEqual({ C: 5, B: 8, A: 9 })
    expect(last?.gantt.join('')).toBe('AABBCAABA')
    expect(last?.done).toBe(true)
  })

  it('FCFS atende na ordem de chegada', () => {
    const last = schedulerSteps(lessonProcs, 'fcfs').at(-1)
    expect(last?.completion).toEqual({ A: 5, B: 8, C: 9 })
    expect(last?.contextSwitches).toBe(2)
  })

  it('SJF roda o mais curto primeiro e reduz a espera média', () => {
    const sjf = schedulerSteps(lessonProcs, 'sjf').at(-1)
    const fcfs = schedulerSteps(lessonProcs, 'fcfs').at(-1)
    expect(sjf?.gantt.join('')).toBe('CBBBAAAAA')
    const wait = (completion: Record<string, number> | undefined) =>
      average(schedulerMetrics(lessonProcs, completion ?? {}).map((m) => m.waiting))
    expect(wait(sjf?.completion)).toBeLessThan(wait(fcfs?.completion))
  })

  it('registra CPU ociosa quando nenhum processo chegou', () => {
    const last = schedulerSteps([{ name: 'A', arrival: 2, burst: 1 }], 'fcfs').at(-1)
    expect(last?.gantt).toEqual([null, null, 'A'])
    expect(last?.completion).toEqual({ A: 3 })
  })

  it('o total de unidades executadas é a soma das durações e o tempo restante zera', () => {
    for (const algorithm of ['fcfs', 'sjf', 'rr'] as const) {
      const last = schedulerSteps(lessonProcs, algorithm, 3).at(-1)
      expect(last?.gantt.filter((g) => g !== null)).toHaveLength(9)
      expect(Object.values(last?.remaining ?? {}).every((r) => r === 0)).toBe(true)
    }
  })

  it('começa por um passo inicial e aceita lista vazia', () => {
    const steps = schedulerSteps(lessonProcs, 'rr', 2)
    expect(steps[0]).toMatchObject({ time: 0, running: null, gantt: [], done: false })
    expect(steps[0].queue).toEqual(['A', 'B', 'C'])
    expect(schedulerSteps([], 'fcfs')).toHaveLength(1)
  })
})

describe('schedulerMetrics', () => {
  it('calcula retorno e espera', () => {
    const metrics = schedulerMetrics(lessonProcs, { C: 5, B: 8, A: 9 })
    expect(metrics.find((m) => m.name === 'C')).toEqual({ name: 'C', turnaround: 5, waiting: 4 })
    expect(average([])).toBe(0)
  })
})
