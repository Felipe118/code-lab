import { describe, expect, it } from 'vitest'
import { isShortCorrect, normalizeAnswer, validateQuiz } from '../src/lib/quiz'

const base = { question: 'Pergunta?', explanation: 'Porque sim.' }

describe('validateQuiz', () => {
  it('aceita múltipla escolha válida e converte números em texto', () => {
    const spec = validateQuiz({ ...base, type: 'choice', options: [1, 'dois', 3], answer: 1 })
    expect(spec).toEqual({ ...base, type: 'choice', options: ['1', 'dois', '3'], answer: 1 })
  })

  it('aceita verdadeiro/falso', () => {
    expect(validateQuiz({ ...base, type: 'boolean', answer: false })).toMatchObject({ type: 'boolean', answer: false })
  })

  it('aceita resposta curta com números', () => {
    expect(validateQuiz({ ...base, type: 'short', accept: [11, 'onze'] })).toMatchObject({ accept: ['11', 'onze'] })
  })

  it.each([
    ['tipo desconhecido', { ...base, type: 'x' }, /type/],
    ['sem pergunta', { type: 'boolean', answer: true, explanation: 'e' }, /question/],
    ['sem explicação', { type: 'boolean', answer: true, question: 'q' }, /explanation/],
    ['índice fora do intervalo', { ...base, type: 'choice', options: ['a', 'b'], answer: 2 }, /answer/],
    ['uma só opção', { ...base, type: 'choice', options: ['a'], answer: 0 }, /options/],
    ['boolean sem booleano', { ...base, type: 'boolean', answer: 'sim' }, /answer/],
    ['short sem accept', { ...base, type: 'short', accept: [] }, /accept/],
    ['não é mapa', 'texto', /mapa/],
  ])('rejeita %s', (_nome, data, mensagem) => {
    expect(() => validateQuiz(data)).toThrow(mensagem)
  })
})

describe('resposta curta', () => {
  it('normaliza acentos, caixa e espaços', () => {
    expect(normalizeAnswer('  Lógaritmo   Binário ')).toBe('logaritmo binario')
  })

  it('aceita qualquer resposta da lista, ignorando acento e caixa', () => {
    expect(isShortCorrect(['Uma', '1'], ' uma ')).toBe(true)
    expect(isShortCorrect(['Uma', '1'], '1')).toBe(true)
  })

  it('rejeita resposta errada ou vazia', () => {
    expect(isShortCorrect(['1'], '2')).toBe(false)
    expect(isShortCorrect(['1'], '   ')).toBe(false)
  })
})
