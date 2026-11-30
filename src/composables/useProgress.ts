import { reactive } from 'vue'

export type ThemeChoice = 'light' | 'dark' | null

export interface QuizResult {
  correct: boolean
  attempts: number
}

export interface PersistedState {
  version: 1
  theme: ThemeChoice
  completed: Record<string, true>
  quiz: Record<string, QuizResult>
  lastLesson: string | null
}

export const STORAGE_KEY = 'corelab:v1'

export function defaultState(): PersistedState {
  return { version: 1, theme: null, completed: {}, quiz: {}, lastLesson: null }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Valida um valor desconhecido como estado persistido. Retorna null se a forma estiver errada. */
export function parseState(raw: unknown): PersistedState | null {
  if (!isRecord(raw) || raw.version !== 1) return null

  const { theme, completed, quiz, lastLesson } = raw
  if (theme !== null && theme !== 'light' && theme !== 'dark') return null
  if (lastLesson !== null && typeof lastLesson !== 'string') return null
  if (!isRecord(completed) || !Object.values(completed).every((value) => value === true)) return null
  if (!isRecord(quiz)) return null

  const quizResults: Record<string, QuizResult> = {}
  for (const [id, result] of Object.entries(quiz)) {
    if (!isRecord(result) || typeof result.correct !== 'boolean') return null
    if (typeof result.attempts !== 'number' || !Number.isInteger(result.attempts) || result.attempts < 0) return null
    quizResults[id] = { correct: result.correct, attempts: result.attempts }
  }

  return {
    version: 1,
    theme,
    completed: Object.fromEntries(Object.keys(completed).map((id) => [id, true as const])),
    quiz: quizResults,
    lastLesson,
  }
}

export type ImportResult = { ok: true } | { ok: false; error: string }

/**
 * Cria o armazenamento de progresso. Recebe o Storage por parâmetro para permitir testes;
 * com `null` (ou se a escrita falhar) o estado fica apenas em memória.
 */
export function createProgress(storage: Storage | null) {
  let persistent = storage !== null

  function load(): PersistedState {
    if (!storage) return defaultState()
    try {
      const text = storage.getItem(STORAGE_KEY)
      if (text === null) return defaultState()
      return parseState(JSON.parse(text)) ?? defaultState()
    } catch {
      return defaultState()
    }
  }

  const state = reactive<PersistedState>(load())

  function persist(): void {
    if (!storage || !persistent) return
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      persistent = false
    }
  }

  return {
    state,
    get isPersistent(): boolean {
      return persistent
    },
    setTheme(theme: ThemeChoice): void {
      state.theme = theme
      persist()
    },
    isCompleted(lessonId: string): boolean {
      return state.completed[lessonId] === true
    },
    setCompleted(lessonId: string, done: boolean): void {
      if (done) {
        state.completed[lessonId] = true
      } else {
        delete state.completed[lessonId]
      }
      persist()
    },
    countCompleted(lessonIds: readonly string[]): number {
      return lessonIds.filter((id) => state.completed[id] === true).length
    },
    recordQuiz(quizId: string, correct: boolean): void {
      const previous = state.quiz[quizId]
      state.quiz[quizId] = { correct, attempts: (previous?.attempts ?? 0) + 1 }
      persist()
    },
    setLastLesson(lessonId: string): void {
      state.lastLesson = lessonId
      persist()
    },
    exportJson(): string {
      return JSON.stringify(state, null, 2)
    },
    importJson(text: string): ImportResult {
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        return { ok: false, error: 'O arquivo não é um JSON válido.' }
      }
      const parsed = parseState(data)
      if (!parsed) return { ok: false, error: 'O arquivo não tem o formato de progresso do CoreLab.' }
      Object.assign(state, parsed)
      persist()
      return { ok: true }
    },
  }
}

export type Progress = ReturnType<typeof createProgress>

let instance: Progress | null = null

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function useProgress(): Progress {
  instance ??= createProgress(browserStorage())
  return instance
}
