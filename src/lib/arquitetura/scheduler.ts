export type SchedulerAlgorithm = 'fcfs' | 'sjf' | 'rr'

export interface Proc {
  name: string
  arrival: number
  burst: number
}

export interface SchedulerStep {
  /** Instante atual (unidades de tempo já executadas). */
  time: number
  /** Processo que rodou na última unidade, ou null (CPU ociosa / passo inicial). */
  running: string | null
  /** Fila de prontos, na ordem em que serão atendidos (round robin e FCFS). */
  queue: string[]
  /** Tempo restante de cada processo. */
  remaining: Record<string, number>
  /** Linha do tempo: um item por unidade executada (null = CPU ociosa). */
  gantt: (string | null)[]
  /** Instante de término dos processos já concluídos. */
  completion: Record<string, number>
  contextSwitches: number
  done: boolean
  message: string
}

export interface ProcMetrics {
  name: string
  turnaround: number
  waiting: number
}

const MAX_TICKS = 1000

/**
 * Simula o escalonamento unidade de tempo por unidade de tempo.
 * FCFS e SJF são não preemptivos; round robin usa o quantum informado.
 * Novos processos que chegam no mesmo instante em que um quantum acaba entram na fila antes do processo interrompido.
 */
export function schedulerSteps(procs: readonly Proc[], algorithm: SchedulerAlgorithm, quantum = 2): SchedulerStep[] {
  const slice = Math.max(1, Math.floor(quantum))
  const remaining: Record<string, number> = {}
  const completion: Record<string, number> = {}
  for (const p of procs) remaining[p.name] = p.burst

  const arrivals = procs
    .map((p, order) => ({ ...p, order }))
    .sort((a, b) => a.arrival - b.arrival || a.order - b.order)
  const burstOf = new Map(procs.map((p) => [p.name, p.burst]))
  const arrivalOf = new Map(procs.map((p) => [p.name, p.arrival]))

  let queue: string[] = []
  let admitted = 0
  let time = 0
  let running: string | null = null
  let lastRan: string | null = null
  let used = 0
  let switches = 0
  const gantt: (string | null)[] = []

  const snapshot = (message: string, ran: string | null): SchedulerStep => ({
    time,
    running: ran,
    queue: [...queue],
    remaining: { ...remaining },
    gantt: [...gantt],
    completion: { ...completion },
    contextSwitches: switches,
    done: procs.every((p) => completion[p.name] !== undefined),
    message,
  })

  const admit = (): string[] => {
    const entered: string[] = []
    while (admitted < arrivals.length && arrivals[admitted].arrival <= time) {
      queue.push(arrivals[admitted].name)
      entered.push(arrivals[admitted].name)
      admitted += 1
    }
    return entered
  }

  admit()
  const steps: SchedulerStep[] = []
  steps.push(snapshot(procs.length === 0 ? 'Nenhum processo para escalonar.' : 'Instante 0: a fila de prontos está montada.', null))
  if (procs.length === 0) {
    steps[0].done = true
    return steps
  }

  while (steps.length < MAX_TICKS && !steps[steps.length - 1].done) {
    let note = ''
    if (running === null) {
      if (queue.length === 0) {
        gantt.push(null)
        time += 1
        const entered = admit()
        steps.push(snapshot(`CPU ociosa: nenhum processo pronto${entered.length ? `; chega ${entered.join(', ')}` : ''}.`, null))
        continue
      }
      let pickIndex = 0
      if (algorithm === 'sjf') {
        queue.forEach((name, i) => {
          const best = queue[pickIndex]
          const better =
            (burstOf.get(name) ?? 0) < (burstOf.get(best) ?? 0) ||
            ((burstOf.get(name) ?? 0) === (burstOf.get(best) ?? 0) && (arrivalOf.get(name) ?? 0) < (arrivalOf.get(best) ?? 0))
          if (better) pickIndex = i
        })
      }
      running = queue.splice(pickIndex, 1)[0]
      used = 0
      if (lastRan !== null && lastRan !== running) {
        switches += 1
        note = `Troca de contexto: ${lastRan} sai, ${running} entra. `
      } else {
        note = `${running} é escolhido. `
      }
    }

    const current: string = running
    remaining[current] -= 1
    used += 1
    gantt.push(current)
    time += 1
    lastRan = current
    const entered = admit()
    note += `${current} roda 1 unidade (faltam ${remaining[current]}).`
    if (entered.length) note += ` Chega ${entered.join(', ')}.`

    if (remaining[current] === 0) {
      completion[current] = time
      note += ` ${current} termina no instante ${time}.`
      running = null
    } else if (algorithm === 'rr' && used >= slice) {
      queue.push(current)
      note += ` O quantum (${slice}) acabou: ${current} volta ao fim da fila.`
      running = null
    }

    steps.push(snapshot(note, current))
  }

  return steps
}

/** Tempo de retorno (término - chegada) e de espera (retorno - duração) de cada processo concluído. */
export function schedulerMetrics(procs: readonly Proc[], completion: Record<string, number>): ProcMetrics[] {
  return procs
    .filter((p) => completion[p.name] !== undefined)
    .map((p) => {
      const turnaround = completion[p.name] - p.arrival
      return { name: p.name, turnaround, waiting: turnaround - p.burst }
    })
}

export function average(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length
}
