import { describe, expect, it } from 'vitest'
import { createProgress, defaultState, parseState, STORAGE_KEY } from '../src/composables/useProgress'

class FakeStorage implements Storage {
  private data = new Map<string, string>()
  failWrites = false

  get length(): number {
    return this.data.size
  }
  clear(): void {
    this.data.clear()
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null
  }
  removeItem(key: string): void {
    this.data.delete(key)
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('quota')
    this.data.set(key, value)
  }
}

describe('parseState', () => {
  it('aceita o estado padrão', () => {
    expect(parseState(defaultState())).toEqual(defaultState())
  })

  it.each([
    ['null', null],
    ['versão desconhecida', { ...defaultState(), version: 2 }],
    ['tema inválido', { ...defaultState(), theme: 'azul' }],
    ['completed com valor falso', { ...defaultState(), completed: { a: false } }],
    ['quiz malformado', { ...defaultState(), quiz: { q: { correct: 'sim', attempts: 1 } } }],
    ['lastLesson numérico', { ...defaultState(), lastLesson: 3 }],
  ])('rejeita %s', (_nome, valor) => {
    expect(parseState(valor)).toBeNull()
  })
})

describe('createProgress', () => {
  it('inicia com valores padrão quando não há nada salvo', () => {
    expect(createProgress(new FakeStorage()).state).toEqual(defaultState())
  })

  it('inicia com valores padrão quando o JSON salvo está corrompido', () => {
    const storage = new FakeStorage()
    storage.setItem(STORAGE_KEY, '{quebrado')
    expect(createProgress(storage).state).toEqual(defaultState())
  })

  it('inicia com valores padrão quando o formato salvo é inválido', () => {
    const storage = new FakeStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, theme: 'x' }))
    expect(createProgress(storage).state).toEqual(defaultState())
  })

  it('persiste lição concluída e restaura em uma nova instância', () => {
    const storage = new FakeStorage()
    createProgress(storage).setCompleted('big-o/a', true)
    const restored = createProgress(storage)
    expect(restored.isCompleted('big-o/a')).toBe(true)
  })

  it('desmarca lição concluída', () => {
    const progress = createProgress(new FakeStorage())
    progress.setCompleted('a/b', true)
    progress.setCompleted('a/b', false)
    expect(progress.isCompleted('a/b')).toBe(false)
  })

  it('conta apenas lições concluídas da lista informada', () => {
    const progress = createProgress(new FakeStorage())
    progress.setCompleted('a/1', true)
    progress.setCompleted('b/1', true)
    expect(progress.countCompleted(['a/1', 'a/2'])).toBe(1)
  })

  it('acumula tentativas de exercício', () => {
    const progress = createProgress(new FakeStorage())
    progress.recordQuiz('a/b#0', false)
    progress.recordQuiz('a/b#0', true)
    expect(progress.state.quiz['a/b#0']).toEqual({ correct: true, attempts: 2 })
  })

  it('continua funcionando em memória quando não há storage', () => {
    const progress = createProgress(null)
    progress.setLastLesson('a/b')
    expect(progress.state.lastLesson).toBe('a/b')
    expect(progress.isPersistent).toBe(false)
  })

  it('continua funcionando em memória quando a escrita falha', () => {
    const storage = new FakeStorage()
    storage.failWrites = true
    const progress = createProgress(storage)
    progress.setCompleted('a/b', true)
    expect(progress.isCompleted('a/b')).toBe(true)
    expect(progress.isPersistent).toBe(false)
  })
})

describe('exportar e importar', () => {
  it('importa o que foi exportado', () => {
    const origem = createProgress(new FakeStorage())
    origem.setCompleted('a/b', true)
    origem.setTheme('dark')
    origem.recordQuiz('a/b#0', true)

    const destino = createProgress(new FakeStorage())
    expect(destino.importJson(origem.exportJson())).toEqual({ ok: true })
    expect(destino.state).toEqual(origem.state)
  })

  it('rejeita JSON inválido sem alterar o estado atual', () => {
    const progress = createProgress(new FakeStorage())
    progress.setCompleted('a/b', true)
    const result = progress.importJson('não é json')
    expect(result.ok).toBe(false)
    expect(progress.isCompleted('a/b')).toBe(true)
  })

  it('rejeita JSON com formato errado sem alterar o estado atual', () => {
    const progress = createProgress(new FakeStorage())
    progress.setCompleted('a/b', true)
    const result = progress.importJson(JSON.stringify({ version: 9 }))
    expect(result.ok).toBe(false)
    expect(progress.isCompleted('a/b')).toBe(true)
  })

  it('persiste o estado importado', () => {
    const storage = new FakeStorage()
    const origem = createProgress(new FakeStorage())
    origem.setCompleted('x/y', true)
    createProgress(storage).importJson(origem.exportJson())
    expect(createProgress(storage).isCompleted('x/y')).toBe(true)
  })
})
