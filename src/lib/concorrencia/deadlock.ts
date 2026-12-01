export type ThreadId = 'A' | 'B'
export type LockId = 'L1' | 'L2'
export type LockOrder = readonly [LockId, LockId]
export type DeadlockStatus = 'running' | 'done' | 'deadlock'

export type DeadlockEvent =
  | { kind: 'start' }
  | { kind: 'acquire'; thread: ThreadId; lock: LockId }
  | { kind: 'blocked'; thread: ThreadId; lock: LockId; holder: ThreadId }
  | { kind: 'work'; thread: ThreadId }
  | { kind: 'release'; thread: ThreadId; lock: LockId }
  | { kind: 'deadlock'; cycle: readonly ThreadId[] }
  | { kind: 'end' }

/** Aresta do grafo de espera: `from` espera um lock que `to` possui. */
export interface WaitEdge {
  from: ThreadId
  to: ThreadId
  lock: LockId
}

export interface DeadlockStep {
  event: DeadlockEvent
  holders: Record<LockId, ThreadId | null>
  waitingFor: Record<ThreadId, LockId | null>
  edges: WaitEdge[]
  /** Ciclo no grafo de espera (threads em ordem), ou null. */
  cycle: ThreadId[] | null
  /** Quantos passos cada thread concluiu (de 5). */
  progress: Record<ThreadId, number>
  status: DeadlockStatus
  message: string
}

export type DeadlockConfig = Record<ThreadId, LockOrder>

export const THREADS: readonly ThreadId[] = ['A', 'B']
export const LOCKS: readonly LockId[] = ['L1', 'L2']
export const PROGRAM_LENGTH = 5

export interface DeadlockPreset {
  label: string
  schedule: string
}

export const DEADLOCK_PRESETS: readonly DeadlockPreset[] = [
  { label: 'Alternado (ABABABABAB)', schedule: 'ABABABABAB' },
  { label: 'A inteira, depois B (AAAAABBBBB)', schedule: 'AAAAABBBBB' },
]

export function sanitizeSchedule(raw: string): string {
  return raw.toUpperCase().replace(/[^AB]/g, '')
}

/**
 * Procura um ciclo no grafo de espera. Cada thread espera no máximo um lock,
 * então basta seguir a cadeia de arestas a partir de cada thread.
 */
export function findCycle(edges: readonly WaitEdge[]): ThreadId[] | null {
  const next = new Map<ThreadId, ThreadId>(edges.map((e) => [e.from, e.to]))
  for (const start of THREADS) {
    const path: ThreadId[] = []
    let node: ThreadId | undefined = start
    while (node !== undefined && !path.includes(node)) {
      path.push(node)
      node = next.get(node)
    }
    if (node !== undefined) return path.slice(path.indexOf(node))
  }
  return null
}

/** Ordem global: todas as threads pegam L1 antes de L2. */
export function applyGlobalOrder(): DeadlockConfig {
  const ordered: LockOrder = ['L1', 'L2']
  return { A: ordered, B: ordered }
}

/**
 * Simula duas threads com dois locks. Cada thread executa 5 passos:
 * pegar o primeiro lock, pegar o segundo, trabalhar, liberar o segundo, liberar o primeiro.
 * `schedule` indica quem tenta executar a cada vez; letras de threads que não podem avançar são
 * descartadas e, esgotada a lista, a primeira thread que pode avançar segue. Se ninguém pode, há deadlock.
 */
export function deadlockSteps(config: DeadlockConfig, schedule: string, orderedAcquisition: boolean): DeadlockStep[] {
  const orders = orderedAcquisition ? applyGlobalOrder() : config
  const holders: Record<LockId, ThreadId | null> = { L1: null, L2: null }
  const waitingFor: Record<ThreadId, LockId | null> = { A: null, B: null }
  const pc: Record<ThreadId, number> = { A: 0, B: 0 }
  const steps: DeadlockStep[] = []

  function program(t: ThreadId): readonly { op: 'acquire' | 'work' | 'release'; lock: LockId | null }[] {
    const [first, second] = orders[t]
    return [
      { op: 'acquire', lock: first },
      { op: 'acquire', lock: second },
      { op: 'work', lock: null },
      { op: 'release', lock: second },
      { op: 'release', lock: first },
    ]
  }

  const finished = (t: ThreadId): boolean => pc[t] >= PROGRAM_LENGTH

  function canProceed(t: ThreadId): boolean {
    if (finished(t)) return false
    const wanted = waitingFor[t]
    return wanted === null || holders[wanted] === null
  }

  function edges(): WaitEdge[] {
    const result: WaitEdge[] = []
    for (const t of THREADS) {
      const lock = waitingFor[t]
      if (lock === null) continue
      const owner = holders[lock]
      if (owner !== null && owner !== t) result.push({ from: t, to: owner, lock })
    }
    return result
  }

  function snap(event: DeadlockEvent, status: DeadlockStatus, message: string): void {
    const current = edges()
    steps.push({
      event,
      holders: { ...holders },
      waitingFor: { ...waitingFor },
      edges: current,
      cycle: findCycle(current),
      progress: { ...pc },
      status,
      message,
    })
  }

  function run(t: ThreadId): void {
    const instruction = program(t)[pc[t]]
    if (instruction === undefined) return
    const { op, lock } = instruction
    if (op === 'acquire' && lock !== null) {
      const owner = holders[lock]
      if (owner !== null && owner !== t) {
        waitingFor[t] = lock
        snap({ kind: 'blocked', thread: t, lock, holder: owner }, 'running', `${t} quer ${lock}, mas ${owner} está com ele. ${t} espera.`)
        return
      }
      waitingFor[t] = null
      holders[lock] = t
      pc[t] += 1
      snap({ kind: 'acquire', thread: t, lock }, 'running', `${t} pega ${lock}.`)
      return
    }
    if (op === 'release' && lock !== null) {
      holders[lock] = null
      pc[t] += 1
      snap({ kind: 'release', thread: t, lock }, 'running', `${t} libera ${lock}.`)
      return
    }
    pc[t] += 1
    snap({ kind: 'work', thread: t }, 'running', `${t} está com os dois locks e executa a região crítica.`)
  }

  snap({ kind: 'start' }, 'running', 'Duas threads, dois locks livres. Cada thread pega os locks na ordem indicada.')

  const queue = [...sanitizeSchedule(schedule)]
  let guard = 0
  while (guard < 200) {
    guard += 1
    const unfinished = THREADS.filter((t) => !finished(t))
    if (unfinished.length === 0) {
      snap({ kind: 'end' }, 'done', 'As duas threads terminaram sem travar.')
      break
    }
    if (!unfinished.some(canProceed)) {
      const cycle = findCycle(edges()) ?? []
      snap(
        { kind: 'deadlock', cycle },
        'deadlock',
        `Deadlock: ${cycle.join(' espera ')}${cycle.length > 0 ? ` espera ${cycle[0]}` : ''}. Ninguém pode avançar e ninguém vai liberar um lock.`,
      )
      break
    }
    let chosen: ThreadId | undefined
    while (queue.length > 0 && chosen === undefined) {
      const letter = queue.shift()
      const candidate: ThreadId = letter === 'A' ? 'A' : 'B'
      if (canProceed(candidate)) chosen = candidate
    }
    run(chosen ?? unfinished.find(canProceed) ?? 'A')
  }

  return steps
}
