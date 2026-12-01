export type Role = 'producer' | 'consumer'
export type BlockReason = 'full' | 'empty'

export interface PcConfig {
  /** Posições do buffer (1 a 8). */
  capacity: number
  /** Número de produtores (1 a 3). */
  producers: number
  /** Número de consumidores (1 a 3). */
  consumers: number
  /** Ticks que um produtor gasta para fabricar um item (1 a 6). */
  produceTime: number
  /** Ticks que um consumidor gasta para processar um item (1 a 6). */
  consumeTime: number
  /** Duração da simulação em ticks (5 a 100). */
  ticks: number
}

export const DEFAULT_PC_CONFIG: PcConfig = {
  capacity: 3,
  producers: 1,
  consumers: 1,
  produceTime: 1,
  consumeTime: 2,
  ticks: 30,
}

export type WorkerView =
  | { id: string; role: Role; phase: 'working'; remaining: number }
  | { id: string; role: Role; phase: 'blocked'; reason: BlockReason }

export type PcEvent =
  | { kind: 'put'; worker: string; item: number }
  | { kind: 'take'; worker: string; item: number }
  | { kind: 'block'; worker: string; reason: BlockReason }

export interface PcStep {
  tick: number
  /** Itens no buffer, do mais antigo para o mais novo. */
  buffer: number[]
  capacity: number
  workers: WorkerView[]
  events: PcEvent[]
  produced: number
  consumed: number
  /** Soma de (trabalhador bloqueado × tick), por papel. */
  producerBlockedTicks: number
  consumerBlockedTicks: number
  message: string
}

function clampInt(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min
}

export function normalizePcConfig(config: PcConfig): PcConfig {
  return {
    capacity: clampInt(config.capacity, 1, 8),
    producers: clampInt(config.producers, 1, 3),
    consumers: clampInt(config.consumers, 1, 3),
    produceTime: clampInt(config.produceTime, 1, 6),
    consumeTime: clampInt(config.consumeTime, 1, 6),
    ticks: clampInt(config.ticks, 5, 100),
  }
}

interface Worker {
  id: string
  role: Role
  remaining: number
  blocked: BlockReason | null
}

function describe(events: readonly PcEvent[], tick: number): string {
  if (events.length === 0) return `Tick ${tick}: todos trabalhando, nada entra nem sai do buffer.`
  const parts = events.map((e) => {
    switch (e.kind) {
      case 'put':
        return `${e.worker} coloca o item ${e.item} no buffer`
      case 'take':
        return `${e.worker} retira o item ${e.item}`
      case 'block':
        return e.reason === 'full' ? `${e.worker} encontra o buffer cheio e espera` : `${e.worker} encontra o buffer vazio e espera`
    }
  })
  return `Tick ${tick}: ${parts.join('; ')}.`
}

/**
 * Simula um buffer limitado. A cada tick, produtores e depois consumidores (em ordem de id) agem:
 * quem terminou o trabalho tenta colocar/retirar; se o buffer está cheio/vazio, fica bloqueado
 * e tenta de novo nos ticks seguintes. Primeiro passo (tick 0) é o estado inicial.
 */
export function producerConsumerSteps(input: PcConfig): PcStep[] {
  const config = normalizePcConfig(input)
  const workers: Worker[] = [
    ...Array.from({ length: config.producers }, (_, i): Worker => ({ id: `P${i + 1}`, role: 'producer', remaining: config.produceTime, blocked: null })),
    ...Array.from({ length: config.consumers }, (_, i): Worker => ({ id: `C${i + 1}`, role: 'consumer', remaining: config.consumeTime, blocked: null })),
  ]
  // Consumidores começam tentando retirar, antes de existir qualquer item.
  for (const w of workers) if (w.role === 'consumer') w.remaining = 0

  const buffer: number[] = []
  const steps: PcStep[] = []
  let nextItem = 1
  let produced = 0
  let consumed = 0
  let producerBlocked = 0
  let consumerBlocked = 0

  function view(w: Worker): WorkerView {
    return w.blocked !== null
      ? { id: w.id, role: w.role, phase: 'blocked', reason: w.blocked }
      : { id: w.id, role: w.role, phase: 'working', remaining: w.remaining }
  }

  function snap(tick: number, events: PcEvent[], message: string): void {
    steps.push({
      tick,
      buffer: [...buffer],
      capacity: config.capacity,
      workers: workers.map(view),
      events,
      produced,
      consumed,
      producerBlockedTicks: producerBlocked,
      consumerBlockedTicks: consumerBlocked,
      message,
    })
  }

  snap(0, [], `Buffer vazio com ${config.capacity} posições. Produtores começam a fabricar; consumidores esperam itens.`)

  for (let tick = 1; tick <= config.ticks; tick += 1) {
    const events: PcEvent[] = []
    for (const w of workers) {
      if (w.blocked === null && w.remaining > 1) {
        w.remaining -= 1
        continue
      }
      // Pronto para tentar (terminou de trabalhar ou já estava bloqueado).
      if (w.role === 'producer') {
        if (buffer.length < config.capacity) {
          const item = nextItem
          nextItem += 1
          buffer.push(item)
          produced += 1
          w.blocked = null
          w.remaining = config.produceTime
          events.push({ kind: 'put', worker: w.id, item })
        } else {
          if (w.blocked === null) events.push({ kind: 'block', worker: w.id, reason: 'full' })
          w.blocked = 'full'
        }
      } else {
        const item = buffer.shift()
        if (item !== undefined) {
          consumed += 1
          w.blocked = null
          w.remaining = config.consumeTime
          events.push({ kind: 'take', worker: w.id, item })
        } else {
          if (w.blocked === null) events.push({ kind: 'block', worker: w.id, reason: 'empty' })
          w.blocked = 'empty'
        }
      }
    }
    for (const w of workers) {
      if (w.blocked === null) continue
      if (w.role === 'producer') producerBlocked += 1
      else consumerBlocked += 1
    }
    snap(tick, events, describe(events, tick))
  }

  return steps
}
