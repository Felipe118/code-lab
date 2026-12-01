export type ThreadId = 'A' | 'B'
export type RaceMode = 'none' | 'lock' | 'atomic'
export type RaceOp = 'lock' | 'read' | 'add' | 'write' | 'unlock' | 'atomicAdd'

export type RaceEvent =
  | { kind: 'start' }
  | { kind: 'exec'; thread: ThreadId; op: RaceOp }
  | { kind: 'blocked'; thread: ThreadId }

export interface RaceStep {
  event: RaceEvent
  /** Valor do contador compartilhado na memória. */
  counter: number
  /** Registrador privado de cada thread (null = ainda não leu). */
  registers: Record<ThreadId, number | null>
  /** Quantos passos cada thread já concluiu. */
  progress: Record<ThreadId, number>
  /** Dono do lock, quando o modo usa lock. */
  holder: ThreadId | null
  /** Threads que tentaram pegar o lock e esperam. */
  waiting: ThreadId[]
  /** Incrementos que as threads já gravaram (cada thread faz um). */
  completedIncrements: number
  /** Atualizações perdidas até agora: incrementos concluídos que não aparecem no contador. */
  lostUpdates: number
  done: boolean
  message: string
}

export interface RacePreset {
  label: string
  schedule: string
}

export const RACE_PRESETS: readonly RacePreset[] = [
  { label: 'Sequencial (A inteira, depois B)', schedule: 'AAABBB' },
  { label: 'Intercalada (ABABAB): perde atualização', schedule: 'ABABAB' },
  { label: 'A lê, B faz tudo, A grava', schedule: 'ABBBAA' },
]

const THREADS: readonly ThreadId[] = ['A', 'B']

export function programFor(mode: RaceMode): readonly RaceOp[] {
  switch (mode) {
    case 'none':
      return ['read', 'add', 'write']
    case 'lock':
      return ['lock', 'read', 'add', 'write', 'unlock']
    case 'atomic':
      return ['atomicAdd']
  }
}

/** Mantém apenas as letras A e B (ignora o resto e a caixa). */
export function sanitizeSchedule(raw: string): string {
  return raw.toUpperCase().replace(/[^AB]/g, '')
}

export const OP_LABEL: Record<RaceOp, string> = {
  lock: 'lock()',
  read: 'ler contador',
  add: 'somar 1',
  write: 'gravar contador',
  unlock: 'unlock()',
  atomicAdd: 'incremento atômico',
}

/**
 * Simula duas threads que incrementam um contador compartilhado.
 * `schedule` é a ordem desejada de execução (ex.: "ABABAB"). Letra de thread já terminada é ignorada;
 * letra de thread que tenta um lock ocupado gera um passo "bloqueada". Terminada a lista, as threads
 * restantes rodam em ordem A, B até o fim.
 */
export function raceSteps(schedule: string, mode: RaceMode): RaceStep[] {
  const program = programFor(mode)
  const counterState = { value: 0 }
  const registers: Record<ThreadId, number | null> = { A: null, B: null }
  const pc: Record<ThreadId, number> = { A: 0, B: 0 }
  const waiting = new Set<ThreadId>()
  let holder: ThreadId | null = null
  const steps: RaceStep[] = []

  const finished = (t: ThreadId): boolean => pc[t] >= program.length
  const completed = (): number => THREADS.filter(finished).length

  function snap(event: RaceEvent, message: string): void {
    const allDone = THREADS.every(finished)
    const lost = Math.max(0, completed() - counterState.value)
    steps.push({
      event,
      counter: counterState.value,
      registers: { ...registers },
      progress: { ...pc },
      holder,
      waiting: THREADS.filter((t) => waiting.has(t)),
      completedIncrements: completed(),
      lostUpdates: lost,
      done: allDone,
      message: allDone
        ? `${message} Fim: o contador vale ${counterState.value}, o esperado era ${THREADS.length}.${lost > 0 ? ` ${lost} atualização perdida.` : ''}`
        : message,
    })
  }

  function nextOp(t: ThreadId): RaceOp | undefined {
    return program[pc[t]]
  }

  function canRun(t: ThreadId): boolean {
    if (finished(t)) return false
    return !(nextOp(t) === 'lock' && holder !== null && holder !== t)
  }

  function exec(t: ThreadId): void {
    const op = nextOp(t)
    if (op === undefined) return
    if (op === 'lock' && holder !== null && holder !== t) {
      waiting.add(t)
      snap({ kind: 'blocked', thread: t }, `${t} tenta pegar o lock, mas ${holder} está com ele. ${t} fica bloqueada.`)
      return
    }
    waiting.delete(t)
    let message = ''
    switch (op) {
      case 'lock':
        holder = t
        message = `${t} pega o lock.`
        break
      case 'read':
        registers[t] = counterState.value
        message = `${t} lê o contador da memória (${counterState.value}) para o seu registrador.`
        break
      case 'add':
        registers[t] = (registers[t] ?? 0) + 1
        message = `${t} soma 1 no registrador: ${registers[t]}.`
        break
      case 'write':
        counterState.value = registers[t] ?? counterState.value
        message = `${t} grava ${counterState.value} no contador, sobrescrevendo o que estiver lá.`
        break
      case 'unlock':
        holder = null
        message = `${t} libera o lock.`
        break
      case 'atomicAdd':
        counterState.value += 1
        message = `${t} incrementa o contador em uma única operação indivisível: ${counterState.value}.`
        break
    }
    pc[t] += 1
    snap({ kind: 'exec', thread: t, op }, message)
  }

  snap({ kind: 'start' }, 'O contador começa em 0. Cada thread quer incrementá-lo uma vez.')

  for (const letter of sanitizeSchedule(schedule)) {
    const t: ThreadId = letter === 'A' ? 'A' : 'B'
    if (finished(t)) continue
    exec(t)
  }

  let guard = 0
  while (!THREADS.every(finished) && guard < 100) {
    guard += 1
    const runnable = THREADS.find(canRun)
    if (runnable === undefined) break
    exec(runnable)
  }

  return steps
}
