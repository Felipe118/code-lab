import { describe, expect, it } from 'vitest'
import { estimateGrowth, GROWTH, type Measurement } from '../src/lib/complexity'
import { formatCompact, formatCount, linearTicks, logTicks } from '../src/lib/chart'

function measure(fn: (n: number) => number, base = 10): Measurement[] {
  return Array.from({ length: 8 }, (_, i) => {
    const n = base * 2 ** i
    return { n, ops: fn(n) }
  })
}

describe('estimateGrowth', () => {
  it.each([
    ['constante', (n: number) => 5 + 0 * n, '1'],
    ['logarítmico', (n: number) => Math.floor(Math.log2(n)), 'logn'],
    ['linear com constante e termo fixo', (n: number) => 3 * n + 5, 'n'],
    ['linear com termo fixo grande', (n: number) => n + 100, 'n'],
    ['n log n', (n: number) => n * Math.log2(n), 'nlogn'],
    ['quadrático (soma de 1..n)', (n: number) => (n * (n + 1)) / 2, 'n2'],
    ['cúbico', (n: number) => n ** 3, 'n3'],
  ])('reconhece crescimento %s', (_nome, fn, esperado) => {
    expect(estimateGrowth(measure(fn))?.id).toBe(esperado)
  })

  it('reconhece crescimento exponencial com n pequeno', () => {
    const points = [1, 2, 4, 8, 16, 32].map((n) => ({ n, ops: 2 ** n }))
    expect(estimateGrowth(points)?.id).toBe('2n')
  })

  it('informa a razão ao dobrar n', () => {
    const estimate = estimateGrowth(measure((n) => n * n))
    expect(estimate?.ratio).toBeCloseTo(4, 5)
    expect(estimate?.exponent).toBeCloseTo(2, 5)
  })

  it('retorna null sem operações contadas ou com poucos pontos', () => {
    expect(estimateGrowth(measure(() => 0))).toBeNull()
    expect(estimateGrowth([{ n: 10, ops: 5 }])).toBeNull()
    expect(estimateGrowth([])).toBeNull()
  })

  it('ignora pontos sem operações ao escolher os dois últimos', () => {
    const points: Measurement[] = [
      { n: 10, ops: 10 },
      { n: 20, ops: 20 },
      { n: 40, ops: 0 },
    ]
    expect(estimateGrowth(points)?.id).toBe('n')
  })
})

describe('GROWTH', () => {
  it('está em ordem crescente de custo para n = 20', () => {
    const values = GROWTH.map((growth) => growth.fn(20))
    expect(values).toEqual([...values].sort((a, b) => a - b))
  })
})

describe('chart helpers', () => {
  it('gera marcações lineares redondas', () => {
    expect(linearTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100])
  })

  it('gera marcações logarítmicas em potências de 10', () => {
    expect(logTicks(1, 10000)).toEqual([1, 10, 100, 1000, 10000])
  })

  it('espaça as marcações logarítmicas quando há muitas décadas', () => {
    expect(logTicks(1, 1e100).length).toBeLessThanOrEqual(8)
  })

  it('formata números de forma compacta', () => {
    expect(formatCompact(500)).toBe('500')
    expect(formatCompact(1500)).toBe('1,5k')
    expect(formatCompact(2_000_000)).toBe('2M')
    expect(formatCompact(1e12)).toBe('1e12')
  })

  it('formata contagens para tabelas', () => {
    expect(formatCount(1024)).toBe('1.024')
    expect(formatCount(Infinity)).toBe('∞')
    expect(formatCount(1e15)).toContain('e15')
  })
})
