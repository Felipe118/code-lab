import { describe, expect, it } from 'vitest'
import { raceSteps, sanitizeSchedule, type RaceMode } from '../src/lib/concorrencia/race'
import { deadlockSteps, findCycle, type DeadlockConfig } from '../src/lib/concorrencia/deadlock'
import { SCENARIOS, eventLoopSteps, type ScenarioId } from '../src/lib/concorrencia/eventLoop'
import {
  DEFAULT_PC_CONFIG,
  normalizePcConfig,
  producerConsumerSteps,
  type PcConfig,
  type PcEvent,
} from '../src/lib/concorrencia/producerConsumer'

/** Todas as strings de A/B com o tamanho dado. */
function allSchedules(length: number): string[] {
  let result = ['']
  for (let i = 0; i < length; i += 1) result = result.flatMap((s) => [`${s}A`, `${s}B`])
  return result
}

describe('raceSteps', () => {
  it('execução sequencial não perde atualização', () => {
    const last = raceSteps('AAABBB', 'none').at(-1)
    expect(last?.counter).toBe(2)
    expect(last?.lostUpdates).toBe(0)
    expect(last?.done).toBe(true)
  })

  it('intercalação ABABAB sem proteção perde uma atualização', () => {
    const last = raceSteps('ABABAB', 'none').at(-1)
    expect(last?.counter).toBe(1)
    expect(last?.lostUpdates).toBe(1)
  })

  it('com lock ou operação atômica o resultado é 2 em qualquer ordem', () => {
    const modes: RaceMode[] = ['lock', 'atomic']
    for (const mode of modes) {
      for (const schedule of allSchedules(10)) {
        const last = raceSteps(schedule, mode).at(-1)
        expect(last?.counter, `${mode} ${schedule}`).toBe(2)
        expect(last?.done).toBe(true)
      }
    }
  })

  it('sem proteção o resultado é 1 ou 2, e os dois ocorrem', () => {
    const finals = new Set(allSchedules(6).map((s) => raceSteps(s, 'none').at(-1)?.counter))
    expect(finals).toEqual(new Set([1, 2]))
  })

  it('com lock, a segunda thread fica bloqueada enquanto a primeira segura o lock', () => {
    const steps = raceSteps('ABAAAA', 'lock')
    const blocked = steps.find((s) => s.event.kind === 'blocked')
    expect(blocked?.waiting).toEqual(['B'])
    expect(blocked?.holder).toBe('A')
  })

  it('sanitizeSchedule mantém só A e B', () => {
    expect(sanitizeSchedule('a-b x?AB')).toBe('ABAB')
  })
})

describe('deadlock', () => {
  const crossed: DeadlockConfig = { A: ['L1', 'L2'], B: ['L2', 'L1'] }

  it('findCycle detecta ciclo e ignora grafo sem ciclo', () => {
    expect(findCycle([])).toBeNull()
    expect(findCycle([{ from: 'A', to: 'B', lock: 'L1' }])).toBeNull()
    const cycle = findCycle([
      { from: 'A', to: 'B', lock: 'L2' },
      { from: 'B', to: 'A', lock: 'L1' },
    ])
    expect([...(cycle ?? [])].sort()).toEqual(['A', 'B'])
  })

  it('ordens cruzadas com execução alternada travam e mostram o ciclo', () => {
    const last = deadlockSteps(crossed, 'ABABABABAB', false).at(-1)
    expect(last?.status).toBe('deadlock')
    expect([...(last?.cycle ?? [])].sort()).toEqual(['A', 'B'])
    expect(last?.edges).toHaveLength(2)
  })

  it('ordens cruzadas sem sobreposição terminam sem deadlock', () => {
    const last = deadlockSteps(crossed, 'AAAAABBBBB', false).at(-1)
    expect(last?.status).toBe('done')
    expect(last?.cycle).toBeNull()
  })

  it('aquisição em ordem global nunca trava, em nenhuma intercalação', () => {
    for (const schedule of allSchedules(10)) {
      const steps = deadlockSteps(crossed, schedule, true)
      expect(steps.at(-1)?.status, schedule).toBe('done')
      expect(steps.some((s) => s.cycle !== null)).toBe(false)
    }
  })

  it('mesma ordem nas duas threads nunca trava', () => {
    const same: DeadlockConfig = { A: ['L2', 'L1'], B: ['L2', 'L1'] }
    for (const schedule of allSchedules(8)) {
      expect(deadlockSteps(same, schedule, false).at(-1)?.status).toBe('done')
    }
  })
})

describe('eventLoopSteps', () => {
  const expectedOutput: Record<ScenarioId, string[]> = {
    basico: ['A', 'D', 'C', 'B'],
    'async-await': ['início', 'f: antes', 'fim', 'f: depois', 'timer'],
    timers: ['script', 'T1 (0ms)', 'micro do T1', 'T3 (0ms)', 'T2 (100ms)'],
    bloqueio: ['fim do script', 'timer de 10ms'],
  }

  for (const scenario of SCENARIOS) {
    it(`cenário "${scenario.id}" produz a ordem de saída do JavaScript real`, () => {
      const last = eventLoopSteps(scenario).at(-1)
      expect(last?.output).toEqual(expectedOutput[scenario.id])
      expect(last?.done).toBe(true)
      expect(last?.stack).toEqual([])
      expect(last?.microtasks).toEqual([])
      expect(last?.tasks).toEqual([])
      expect(last?.webApis).toEqual([])
    })

    it(`cenário "${scenario.id}" aponta apenas linhas existentes no código exibido`, () => {
      const lineCount = scenario.source.split('\n').length
      for (const step of eventLoopSteps(scenario)) {
        if (step.line !== null) {
          expect(step.line).toBeGreaterThanOrEqual(1)
          expect(step.line).toBeLessThanOrEqual(lineCount)
        }
      }
    })
  }

  it('tarefa longa atrasa o timer', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'bloqueio')
    expect(scenario).toBeDefined()
    if (!scenario) return
    const expired = eventLoopSteps(scenario).find((s) => s.event.kind === 'timer-expired')
    expect(expired?.event).toMatchObject({ kind: 'timer-expired', late: 40 })
    expect(expired?.stack).toEqual(['script'])
  })

  it('microtarefa criada dentro de timer roda antes do próximo timer', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'timers')
    if (!scenario) throw new Error('cenário ausente')
    const outputs = eventLoopSteps(scenario).map((s) => s.output.length)
    expect(Math.max(...outputs)).toBe(5)
  })
})

describe('producerConsumerSteps', () => {
  const configs: PcConfig[] = [
    DEFAULT_PC_CONFIG,
    { capacity: 1, producers: 3, consumers: 1, produceTime: 1, consumeTime: 5, ticks: 50 },
    { capacity: 8, producers: 1, consumers: 3, produceTime: 6, consumeTime: 1, ticks: 50 },
    { capacity: 2, producers: 2, consumers: 2, produceTime: 3, consumeTime: 3, ticks: 40 },
  ]

  it('buffer nunca passa da capacidade e produzidos − consumidos = itens no buffer', () => {
    for (const config of configs) {
      for (const step of producerConsumerSteps(config)) {
        expect(step.buffer.length).toBeLessThanOrEqual(step.capacity)
        expect(step.produced - step.consumed).toBe(step.buffer.length)
      }
    }
  })

  it('itens saem na ordem em que entraram (FIFO)', () => {
    const taken: number[] = []
    const events: PcEvent[] = producerConsumerSteps(configs[3] ?? DEFAULT_PC_CONFIG).flatMap((s) => s.events)
    for (const e of events) if (e.kind === 'take') taken.push(e.item)
    expect(taken).toEqual([...taken].sort((a, b) => a - b))
    expect(new Set(taken).size).toBe(taken.length)
  })

  it('produtor rápido e consumidor lento: produtor bloqueia com buffer cheio', () => {
    const last = producerConsumerSteps({ ...DEFAULT_PC_CONFIG, capacity: 2, produceTime: 1, consumeTime: 4 }).at(-1)
    expect(last?.producerBlockedTicks).toBeGreaterThan(0)
    expect(last?.buffer).toHaveLength(2)
  })

  it('produtor lento e consumidor rápido: consumidor bloqueia com buffer vazio', () => {
    const last = producerConsumerSteps({ ...DEFAULT_PC_CONFIG, produceTime: 4, consumeTime: 1 }).at(-1)
    expect(last?.consumerBlockedTicks).toBeGreaterThan(0)
    expect(last?.workers.some((w) => w.phase === 'blocked' && w.reason === 'empty')).toBe(true)
  })

  it('normalizePcConfig limita valores e trata NaN', () => {
    const normalized = normalizePcConfig({ capacity: 99, producers: 0, consumers: Number.NaN, produceTime: -3, consumeTime: 2.4, ticks: 1000 })
    expect(normalized).toEqual({ capacity: 8, producers: 1, consumers: 1, produceTime: 1, consumeTime: 2, ticks: 100 })
  })

  it('o passo inicial tem buffer vazio', () => {
    const first = producerConsumerSteps(DEFAULT_PC_CONFIG)[0]
    expect(first?.buffer).toEqual([])
    expect(first?.tick).toBe(0)
  })
})
