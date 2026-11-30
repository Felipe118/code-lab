export interface ChartPoint {
  x: number
  y: number
}

export interface ChartSeries {
  id: string
  label: string
  color: string
  points: ChartPoint[]
  dashed?: boolean
  thick?: boolean
  markers?: boolean
}

/** Passo "redondo" (1, 2 ou 5 vezes uma potência de 10) próximo de `rough`. */
function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough))
  const fraction = rough / power
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * power
}

/** Marcações de eixo linear entre min e max, com no máximo ~`count` valores. */
export function linearTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min]
  const step = niceStep((max - min) / count)
  const ticks: number[] = []
  for (let value = Math.ceil(min / step) * step; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toPrecision(12)))
  }
  return ticks
}

/** Marcações de eixo logarítmico: potências de 10 entre min e max, espaçadas para caber ~`maxTicks`. */
export function logTicks(min: number, max: number, maxTicks = 7): number[] {
  const first = Math.ceil(Math.log10(min) - 1e-9)
  const last = Math.floor(Math.log10(max) + 1e-9)
  const step = Math.max(1, Math.ceil((last - first + 1) / maxTicks))
  const ticks: number[] = []
  for (let exponent = first; exponent <= last; exponent += step) ticks.push(10 ** exponent)
  return ticks
}

/** Formata números de eixo de forma curta: 1.500 -> "1,5k", 2e9 -> "2e9". */
export function formatCompact(value: number): string {
  const abs = Math.abs(value)
  const trim = (n: number): string => String(Number(n.toFixed(2))).replace('.', ',')
  if (abs >= 1e9) return value.toExponential(0).replace('+', '')
  if (abs >= 1e6) return `${trim(value / 1e6)}M`
  if (abs >= 1e3) return `${trim(value / 1e3)}k`
  if (abs > 0 && abs < 0.01) return value.toExponential(0).replace('+', '')
  return trim(value)
}

/** Formata uma contagem para tabela: inteiros com separador, números enormes em notação científica. */
export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  if (Math.abs(value) >= 1e12) return value.toExponential(2).replace('.', ',').replace('+', '')
  const digits = Number.isInteger(value) ? 0 : 2
  return value.toLocaleString('pt-BR', { maximumFractionDigits: digits })
}
