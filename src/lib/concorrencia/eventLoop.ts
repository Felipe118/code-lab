export type ScenarioId = 'basico' | 'async-await' | 'timers' | 'bloqueio'

/** Instrução do mini-programa simulado. `line` é a linha (1 a n) do código exibido ao usuário. */
export type Stmt =
  | { kind: 'log'; line: number; text: string }
  | { kind: 'timer'; line: number; delay: number; label: string; body: readonly Stmt[] }
  | { kind: 'microtask'; line: number; label: string; body: readonly Stmt[] }
  | {
      kind: 'async'
      line: number
      name: string
      before: readonly Stmt[]
      awaitLine: number
      after: readonly Stmt[]
    }
  | { kind: 'work'; line: number; ms: number }

export interface Scenario {
  id: ScenarioId
  title: string
  source: string
  program: readonly Stmt[]
}

export type FrameSource = 'script' | 'microtask' | 'task' | 'call'

export type EventLoopEvent =
  | { kind: 'start' }
  | { kind: 'push'; frame: string; source: FrameSource }
  | { kind: 'pop'; frame: string }
  | { kind: 'log'; text: string }
  | { kind: 'schedule-timer'; label: string; delay: number }
  | { kind: 'enqueue-microtask'; label: string }
  | { kind: 'timer-expired'; label: string; late: number }
  | { kind: 'work'; ms: number }
  | { kind: 'advance-clock'; to: number }
  | { kind: 'end' }

export interface WebApiTimer {
  label: string
  /** Milissegundos que faltam para vencer. */
  remaining: number
}

export interface EventLoopStep {
  event: EventLoopEvent
  stack: string[]
  microtasks: string[]
  tasks: string[]
  webApis: WebApiTimer[]
  output: string[]
  /** Relógio virtual em ms. */
  time: number
  /** Linha do código em execução neste passo, ou null. */
  line: number | null
  message: string
  done: boolean
}

const BASICO: Scenario = {
  id: 'basico',
  title: 'setTimeout e Promise',
  source: [
    "console.log('A')",
    "setTimeout(() => console.log('B'), 0)",
    "Promise.resolve().then(() => console.log('C'))",
    "console.log('D')",
  ].join('\n'),
  program: [
    { kind: 'log', line: 1, text: 'A' },
    { kind: 'timer', line: 2, delay: 0, label: 'timer → B', body: [{ kind: 'log', line: 2, text: 'B' }] },
    { kind: 'microtask', line: 3, label: 'then → C', body: [{ kind: 'log', line: 3, text: 'C' }] },
    { kind: 'log', line: 4, text: 'D' },
  ],
}

const ASYNC_AWAIT: Scenario = {
  id: 'async-await',
  title: 'async/await',
  source: [
    'async function f() {',
    "  console.log('f: antes')",
    '  await null',
    "  console.log('f: depois')",
    '}',
    "console.log('início')",
    "setTimeout(() => console.log('timer'), 0)",
    'f()',
    "console.log('fim')",
  ].join('\n'),
  program: [
    { kind: 'log', line: 6, text: 'início' },
    { kind: 'timer', line: 7, delay: 0, label: 'timer', body: [{ kind: 'log', line: 7, text: 'timer' }] },
    {
      kind: 'async',
      line: 8,
      name: 'f',
      before: [{ kind: 'log', line: 2, text: 'f: antes' }],
      awaitLine: 3,
      after: [{ kind: 'log', line: 4, text: 'f: depois' }],
    },
    { kind: 'log', line: 9, text: 'fim' },
  ],
}

const TIMERS: Scenario = {
  id: 'timers',
  title: 'Vários timers e microtarefa dentro de timer',
  source: [
    "setTimeout(() => console.log('T2 (100ms)'), 100)",
    'setTimeout(() => {',
    "  console.log('T1 (0ms)')",
    "  Promise.resolve().then(() => console.log('micro do T1'))",
    '}, 0)',
    "setTimeout(() => console.log('T3 (0ms)'), 0)",
    "console.log('script')",
  ].join('\n'),
  program: [
    { kind: 'timer', line: 1, delay: 100, label: 'T2 (100 ms)', body: [{ kind: 'log', line: 1, text: 'T2 (100ms)' }] },
    {
      kind: 'timer',
      line: 2,
      delay: 0,
      label: 'T1 (0 ms)',
      body: [
        { kind: 'log', line: 3, text: 'T1 (0ms)' },
        { kind: 'microtask', line: 4, label: 'then → micro do T1', body: [{ kind: 'log', line: 4, text: 'micro do T1' }] },
      ],
    },
    { kind: 'timer', line: 6, delay: 0, label: 'T3 (0 ms)', body: [{ kind: 'log', line: 6, text: 'T3 (0ms)' }] },
    { kind: 'log', line: 7, text: 'script' },
  ],
}

const BLOQUEIO: Scenario = {
  id: 'bloqueio',
  title: 'Tarefa longa bloqueia o laço',
  source: [
    "setTimeout(() => console.log('timer de 10ms'), 10)",
    'calculoPesado() // ocupa a thread por 50 ms',
    "console.log('fim do script')",
  ].join('\n'),
  program: [
    { kind: 'timer', line: 1, delay: 10, label: 'timer de 10 ms', body: [{ kind: 'log', line: 1, text: 'timer de 10ms' }] },
    { kind: 'work', line: 2, ms: 50 },
    { kind: 'log', line: 3, text: 'fim do script' },
  ],
}

export const SCENARIOS: readonly Scenario[] = [BASICO, ASYNC_AWAIT, TIMERS, BLOQUEIO]

export function getScenario(id: ScenarioId): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? BASICO
}

export function isScenarioId(value: unknown): value is ScenarioId {
  return SCENARIOS.some((s) => s.id === value)
}

interface Pending {
  label: string
  body: readonly Stmt[]
}

interface Timer extends Pending {
  due: number
  seq: number
}

/**
 * Executa o cenário e devolve um snapshot por passo: pilha, filas, timers e saída.
 * Regra do laço: terminada a pilha, esvazia todas as microtarefas; depois pega UMA tarefa; repete.
 * Timers vencem por tempo virtual (os que vencem juntos entram na fila na ordem de prazo e registro).
 */
export function eventLoopSteps(scenario: Scenario): EventLoopStep[] {
  const steps: EventLoopStep[] = []
  const stack: string[] = []
  const micro: Pending[] = []
  const tasks: Pending[] = []
  const timers: Timer[] = []
  const output: string[] = []
  let time = 0
  let seq = 0

  function snap(event: EventLoopEvent, message: string, line: number | null, done = false): void {
    steps.push({
      event,
      stack: [...stack],
      microtasks: micro.map((m) => m.label),
      tasks: tasks.map((t) => t.label),
      webApis: timers.map((t) => ({ label: t.label, remaining: Math.max(0, t.due - time) })),
      output: [...output],
      time,
      line,
      message,
      done,
    })
  }

  function expireTimers(): void {
    const expired = timers.filter((t) => t.due <= time).sort((a, b) => a.due - b.due || a.seq - b.seq)
    for (const timer of expired) {
      timers.splice(timers.indexOf(timer), 1)
      tasks.push({ label: timer.label, body: timer.body })
      const late = time - timer.due
      snap(
        { kind: 'timer-expired', label: timer.label, late },
        `O timer "${timer.label}" venceu${late > 0 ? ` (${late} ms de atraso)` : ''}. Seu callback vai para a fila de tarefas e espera a pilha esvaziar.`,
        null,
      )
    }
  }

  function runStmts(body: readonly Stmt[]): void {
    for (const stmt of body) {
      switch (stmt.kind) {
        case 'log':
          output.push(stmt.text)
          snap({ kind: 'log', text: stmt.text }, `console.log escreve "${stmt.text}" na saída.`, stmt.line)
          break
        case 'timer':
          timers.push({ label: stmt.label, body: stmt.body, due: time + stmt.delay, seq })
          seq += 1
          snap(
            { kind: 'schedule-timer', label: stmt.label, delay: stmt.delay },
            `setTimeout entrega o timer de ${stmt.delay} ms às Web APIs. O navegador conta o tempo e a pilha segue livre.`,
            stmt.line,
          )
          break
        case 'microtask':
          micro.push({ label: stmt.label, body: stmt.body })
          snap(
            { kind: 'enqueue-microtask', label: stmt.label },
            `A promise já está resolvida: o callback "${stmt.label}" entra direto na fila de microtarefas.`,
            stmt.line,
          )
          break
        case 'work':
          time += stmt.ms
          snap({ kind: 'work', ms: stmt.ms }, `A thread fica ocupada por ${stmt.ms} ms. Nada mais executa nesse intervalo.`, stmt.line)
          expireTimers()
          break
        case 'async': {
          const frame = `${stmt.name}()`
          stack.push(frame)
          snap({ kind: 'push', frame, source: 'call' }, `${frame} entra na pilha e roda de forma síncrona até o primeiro await.`, stmt.line)
          runStmts(stmt.before)
          micro.push({ label: `${stmt.name} (após await)`, body: stmt.after })
          snap(
            { kind: 'enqueue-microtask', label: `${stmt.name} (após await)` },
            `await devolve o controle a quem chamou. O resto de ${stmt.name} vira uma microtarefa.`,
            stmt.awaitLine,
          )
          stack.pop()
          snap({ kind: 'pop', frame }, `${frame} sai da pilha. A chamada voltou para o script.`, null)
          break
        }
      }
    }
  }

  function runFrame(label: string, body: readonly Stmt[], source: FrameSource): void {
    stack.push(label)
    const message: Record<FrameSource, string> = {
      script: 'O script principal começa a executar na pilha.',
      microtask: `A pilha está vazia. O event loop pega a primeira microtarefa ("${label}") e a executa.`,
      task: `Não há microtarefas. O event loop pega a próxima tarefa ("${label}") e a executa.`,
      call: `${label} entra na pilha.`,
    }
    snap({ kind: 'push', frame: label, source }, message[source], null)
    runStmts(body)
    stack.pop()
    snap({ kind: 'pop', frame: label }, `"${label}" termina e sai da pilha.`, null)
  }

  snap({ kind: 'start' }, 'Pilha, filas e Web APIs vazias. O script vai começar.', null)
  runFrame('script', scenario.program, 'script')

  for (;;) {
    expireTimers()
    const microtask = micro.shift()
    if (microtask !== undefined) {
      runFrame(microtask.label, microtask.body, 'microtask')
      continue
    }
    const task = tasks.shift()
    if (task !== undefined) {
      runFrame(task.label, task.body, 'task')
      continue
    }
    const nextDue = Math.min(...timers.map((t) => t.due))
    if (timers.length > 0 && Number.isFinite(nextDue)) {
      time = Math.max(time, nextDue)
      snap({ kind: 'advance-clock', to: time }, `Tudo ocioso. O relógio avança até ${time} ms, quando o próximo timer vence.`, null)
      continue
    }
    break
  }

  snap({ kind: 'end' }, 'Pilha, filas e timers vazios. O programa terminou.', null, true)
  return steps
}
