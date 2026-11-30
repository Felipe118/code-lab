import { describe, expect, it } from 'vitest'
import { binarySearchSteps, linearSearchComparisons } from '../src/lib/algorithms/search'

const values = [2, 5, 8, 11, 14, 17, 20, 23]

describe('binarySearchSteps', () => {
  it('termina com o índice correto quando o alvo existe', () => {
    const steps = binarySearchSteps(values, 17)
    const last = steps[steps.length - 1]
    expect(last.done).toBe(true)
    expect(last.found).toBe(5)
    expect(values[last.found as number]).toBe(17)
  })

  it('termina sem índice quando o alvo não existe', () => {
    const last = binarySearchSteps(values, 4).at(-1)
    expect(last?.done).toBe(true)
    expect(last?.found).toBeNull()
    expect(last?.low).toBeGreaterThan(last?.high ?? 0)
  })

  it('encontra todos os elementos do array', () => {
    values.forEach((value, index) => {
      expect(binarySearchSteps(values, value).at(-1)?.found).toBe(index)
    })
  })

  it('nunca passa de floor(log2 n) + 1 comparações', () => {
    const big = Array.from({ length: 1000 }, (_, i) => i * 2)
    const limit = Math.floor(Math.log2(big.length)) + 1
    for (let target = -1; target <= 2001; target += 1) {
      const last = binarySearchSteps(big, target).at(-1)
      expect(last?.comparisons).toBeLessThanOrEqual(limit)
    }
  })

  it('começa por um passo sem comparação e com o intervalo completo', () => {
    const first = binarySearchSteps(values, 11)[0]
    expect(first).toMatchObject({ low: 0, high: 7, mid: null, comparisons: 0, done: false })
  })

  it('lida com array vazio e com um único elemento', () => {
    expect(binarySearchSteps([], 1)).toHaveLength(1)
    expect(binarySearchSteps([], 1)[0].done).toBe(true)
    expect(binarySearchSteps([7], 7).at(-1)?.found).toBe(0)
    expect(binarySearchSteps([7], 3).at(-1)?.found).toBeNull()
  })
})

describe('linearSearchComparisons', () => {
  it('conta até a posição do alvo e o array inteiro quando não existe', () => {
    expect(linearSearchComparisons(values, 2)).toBe(1)
    expect(linearSearchComparisons(values, 23)).toBe(8)
    expect(linearSearchComparisons(values, 4)).toBe(8)
  })
})
