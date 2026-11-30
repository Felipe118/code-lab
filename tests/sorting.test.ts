import { describe, expect, it } from 'vitest'
import { makeSortInput, SORT_ALGORITHMS, sortSteps } from '../src/lib/algorithms/sorting'

const inputs: Array<[string, number[]]> = [
  ['vazio', []],
  ['um elemento', [7]],
  ['dois elementos invertidos', [2, 1]],
  ['aleatório', [5, 2, 9, 1, 7, 3, 8, 4, 6]],
  ['ordenado', [1, 2, 3, 4, 5, 6]],
  ['invertido', [6, 5, 4, 3, 2, 1]],
  ['com repetidos', [3, 1, 3, 2, 1, 3, 2]],
]

const byValue = (a: number, b: number): number => a - b

describe.each(SORT_ALGORITHMS)('$label', ({ id, steps }) => {
  it.each(inputs)('termina ordenado com entrada %s', (_nome, input) => {
    const result = steps(input)
    const last = result[result.length - 1]
    expect(last.kind).toBe('done')
    expect(last.array).toEqual([...input].sort(byValue))
    expect(last.sorted).toEqual(input.map((_, i) => i))
  })

  it.each(inputs)('mantém os mesmos elementos em todos os passos (entrada %s)', (_nome, input) => {
    const expected = [...input].sort(byValue)
    for (const step of steps(input)) {
      expect([...step.array].sort(byValue)).toEqual(expected)
    }
  })

  it('começa no array original e não altera a entrada', () => {
    const input = [4, 3, 2, 1]
    const result = steps(input)
    expect(result[0].array).toEqual([4, 3, 2, 1])
    expect(input).toEqual([4, 3, 2, 1])
  })

  it('gera retratos independentes (alterar um passo não afeta os outros)', () => {
    const result = steps([3, 1, 2])
    const snapshot = JSON.stringify(result[0])
    result[1].array.push(99)
    expect(JSON.stringify(result[0])).toBe(snapshot)
  })

  it('não diminui os contadores ao longo dos passos', () => {
    const result = steps([5, 2, 9, 1, 7, 3, 8])
    for (let i = 1; i < result.length; i++) {
      expect(result[i].comparisons).toBeGreaterThanOrEqual(result[i - 1].comparisons)
      expect(result[i].moves).toBeGreaterThanOrEqual(result[i - 1].moves)
    }
  })

  it('só aponta posições que existem no array', () => {
    for (const step of steps([5, 2, 9, 1, 7])) {
      for (const position of [...step.active, ...step.sorted]) {
        expect(position).toBeGreaterThanOrEqual(0)
        expect(position).toBeLessThan(step.array.length)
      }
    }
  })

  it(`sortSteps("${id}") usa o mesmo gerador`, () => {
    expect(sortSteps(id, [3, 1, 2])).toEqual(steps([3, 1, 2]))
  })
})

function last<T>(items: T[]): T {
  return items[items.length - 1]
}

describe('custos observados', () => {
  it('bubble sort com parada antecipada faz n-1 comparações em entrada ordenada', () => {
    expect(last(sortSteps('bubble', [1, 2, 3, 4, 5, 6])).comparisons).toBe(5)
  })

  it('bubble sort em entrada invertida faz n(n-1)/2 comparações e trocas', () => {
    const finalStep = last(sortSteps('bubble', [6, 5, 4, 3, 2, 1]))
    expect(finalStep.comparisons).toBe(15)
    expect(finalStep.moves).toBe(15)
  })

  it('insertion sort faz n-1 comparações em entrada ordenada e 0 trocas', () => {
    const finalStep = last(sortSteps('insertion', [1, 2, 3, 4, 5, 6]))
    expect(finalStep.comparisons).toBe(5)
    expect(finalStep.moves).toBe(0)
  })

  it('insertion sort faz tantas trocas quanto inversões existem', () => {
    // Inversões de [3,1,2]: (3,1) e (3,2) = 2
    expect(last(sortSteps('insertion', [3, 1, 2])).moves).toBe(2)
  })

  it('quick sort com pivô no fim faz n(n-1)/2 comparações em entrada ordenada', () => {
    expect(last(sortSteps('quick', [1, 2, 3, 4, 5, 6])).comparisons).toBe(15)
  })

  it('quick sort em entrada aleatória faz bem menos comparações que o pior caso', () => {
    const input = makeSortInput('random', 30, 1)
    expect(last(sortSteps('quick', input)).comparisons).toBeLessThan((30 * 29) / 2 / 2)
  })

  it('merge sort nunca passa de n*ceil(log2 n) comparações', () => {
    for (const kind of ['random', 'sorted', 'reversed'] as const) {
      const n = 25
      const finalStep = last(sortSteps('merge', makeSortInput(kind, n, 3)))
      expect(finalStep.comparisons).toBeLessThanOrEqual(n * Math.ceil(Math.log2(n)))
    }
  })
})

describe('makeSortInput', () => {
  it('gera permutações de 1..n no formato pedido', () => {
    expect(makeSortInput('sorted', 4, 0)).toEqual([1, 2, 3, 4])
    expect(makeSortInput('reversed', 4, 0)).toEqual([4, 3, 2, 1])
    expect(makeSortInput('random', 10, 5).slice().sort(byValue)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('é determinístico para a mesma semente e muda com outra', () => {
    expect(makeSortInput('random', 12, 7)).toEqual(makeSortInput('random', 12, 7))
    expect(makeSortInput('random', 12, 7)).not.toEqual(makeSortInput('random', 12, 8))
  })
})
