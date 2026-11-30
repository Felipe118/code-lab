export type GrowthId = '1' | 'logn' | 'n' | 'nlogn' | 'n2' | 'n3' | '2n' | 'nfact'

export interface GrowthClass {
  id: GrowthId
  label: string
  color: string
  /** Operações para uma entrada de tamanho n (n >= 1). */
  fn: (n: number) => number
  /** Crescimento explosivo (exponencial ou fatorial). */
  explosive: boolean
}

function factorial(n: number): number {
  let result = 1
  for (let i = 2; i <= n; i++) result *= i
  return result
}

/** Classes de crescimento, da mais lenta para a mais rápida. Cores legíveis nos dois temas. */
export const GROWTH: readonly GrowthClass[] = [
  { id: '1', label: 'O(1)', color: '#16a34a', fn: () => 1, explosive: false },
  { id: 'logn', label: 'O(log n)', color: '#0ea5e9', fn: (n) => Math.log2(n), explosive: false },
  { id: 'n', label: 'O(n)', color: '#6366f1', fn: (n) => n, explosive: false },
  { id: 'nlogn', label: 'O(n log n)', color: '#a855f7', fn: (n) => n * Math.log2(n), explosive: false },
  { id: 'n2', label: 'O(n²)', color: '#ec4899', fn: (n) => n ** 2, explosive: false },
  { id: 'n3', label: 'O(n³)', color: '#f97316', fn: (n) => n ** 3, explosive: false },
  { id: '2n', label: 'O(2ⁿ)', color: '#ef4444', fn: (n) => 2 ** n, explosive: true },
  { id: 'nfact', label: 'O(n!)', color: '#78716c', fn: factorial, explosive: true },
]

export function getGrowth(id: string): GrowthClass | undefined {
  return GROWTH.find((growth) => growth.id === id)
}

export interface Measurement {
  n: number
  ops: number
}

export interface GrowthEstimate {
  id: GrowthId
  label: string
  /** Expoente local k tal que ops ~ n^k entre os dois últimos pontos (ou o equivalente para crescimento explosivo). */
  exponent: number
  /** Quantas vezes as operações multiplicaram quando n foi de n1 para n2 (últimos pontos). */
  ratio: number
}

/**
 * Estima a classe de crescimento pela inclinação entre os dois últimos pontos medidos.
 * É uma heurística: funciona bem quando n cresce por um fator constante (ex.: dobra a cada ponto).
 * Retorna null se não houver dois pontos com operações contadas.
 */
export function estimateGrowth(points: readonly Measurement[]): GrowthEstimate | null {
  const usable = points.filter((point) => point.n >= 1 && point.ops > 0 && Number.isFinite(point.ops))
  if (usable.length < 2) return null

  const before = usable[usable.length - 2]
  const last = usable[usable.length - 1]
  if (last.n <= before.n) return null

  const ratio = last.ops / before.ops
  const exponent = Math.log(ratio) / Math.log(last.n / before.n)

  let id: GrowthId
  if (exponent < 0.07) id = '1'
  else if (exponent < 0.6) id = 'logn'
  else if (exponent < 1.08) id = 'n'
  else if (exponent < 1.4) id = 'nlogn'
  else if (exponent < 2.5) id = 'n2'
  else if (exponent < 3.5) id = 'n3'
  else id = '2n'

  return { id, label: getGrowth(id)?.label ?? id, exponent, ratio }
}
