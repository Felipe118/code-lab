import { describe, expect, it } from 'vitest'
import { cacheSteps, hitRate, matrixAccesses, strideAccesses } from '../src/lib/arquitetura/cache'

describe('cacheSteps', () => {
  it('acesso sequencial erra uma vez por linha', () => {
    const last = cacheSteps(strideAccesses(16, 1), { lineSize: 4, lines: 2 }).at(-1)
    expect(last?.misses).toBe(4)
    expect(last?.hits).toBe(12)
    expect(last?.done).toBe(true)
  })

  it('saltos do tamanho da linha erram em todo acesso', () => {
    const last = cacheSteps(strideAccesses(8, 4), { lineSize: 4, lines: 2 }).at(-1)
    expect(last?.hits).toBe(0)
    expect(last?.misses).toBe(8)
  })

  it('expulsa a linha menos recentemente usada', () => {
    // linhas: 0, 1, 0 (acerto, 0 vira a mais recente), 2 expulsa a 1
    const steps = cacheSteps([0, 4, 0, 8], { lineSize: 4, lines: 2 })
    expect(steps[3].hit).toBe(true)
    expect(steps[4].evicted).toBe(1)
    expect(steps[4].cache).toEqual([0, 2])
  })

  it('soma acertos e falhas ao total de acessos, com passo inicial vazio', () => {
    const accesses = matrixAccesses(6, 'cols')
    const steps = cacheSteps(accesses, { lineSize: 4, lines: 3 })
    expect(steps).toHaveLength(accesses.length + 1)
    expect(steps[0]).toMatchObject({ index: 0, hits: 0, misses: 0, cache: [] })
    const last = steps.at(-1)
    expect((last?.hits ?? 0) + (last?.misses ?? 0)).toBe(accesses.length)
  })

  it('percorrer a matriz por linhas tem mais acertos que por colunas', () => {
    const config = { lineSize: 4, lines: 2 }
    const rows = cacheSteps(matrixAccesses(8, 'rows'), config).at(-1)
    const cols = cacheSteps(matrixAccesses(8, 'cols'), config).at(-1)
    expect(rows?.hits).toBeGreaterThan(cols?.hits ?? Infinity)
  })

  it('aceita lista vazia', () => {
    const steps = cacheSteps([], { lineSize: 4, lines: 2 })
    expect(steps).toHaveLength(1)
    expect(steps[0].done).toBe(true)
  })
})

describe('auxiliares', () => {
  it('matrixAccesses cobre todos os endereços uma vez', () => {
    for (const order of ['rows', 'cols'] as const) {
      expect([...matrixAccesses(4, order)].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i))
    }
  })

  it('hitRate lida com zero acessos', () => {
    expect(hitRate(0, 0)).toBe(0)
    expect(hitRate(3, 1)).toBe(0.75)
  })
})
