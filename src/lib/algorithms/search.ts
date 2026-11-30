export interface BinarySearchStep {
  /** Limites do intervalo ainda em jogo no início do passo (inclusivos). */
  low: number
  high: number
  /** Índice comparado neste passo, ou null nos passos sem comparação. */
  mid: number | null
  /** Índice onde o alvo foi encontrado, ou null. */
  found: number | null
  /** Comparações com o alvo feitas até aqui, incluindo este passo. */
  comparisons: number
  done: boolean
  message: string
}

/**
 * Gera todos os passos da busca binária em um array ordenado de forma crescente.
 * Cada passo mostra os limites antes da decisão; o passo seguinte já traz os limites novos.
 */
export function binarySearchSteps(values: readonly number[], target: number): BinarySearchStep[] {
  const steps: BinarySearchStep[] = []
  let low = 0
  let high = values.length - 1
  let comparisons = 0

  if (values.length === 0) {
    return [{ low, high, mid: null, found: null, comparisons, done: true, message: 'O array está vazio: nada a procurar.' }]
  }

  steps.push({
    low,
    high,
    mid: null,
    found: null,
    comparisons,
    done: false,
    message: `Intervalo inicial: índices ${low} a ${high} (${values.length} elementos). Procurando ${target}.`,
  })

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = values[mid]
    comparisons += 1

    if (value === target) {
      steps.push({
        low,
        high,
        mid,
        found: mid,
        comparisons,
        done: true,
        message: `values[${mid}] = ${value} é igual a ${target}: encontrado no índice ${mid}.`,
      })
      return steps
    }

    if (value < target) {
      steps.push({
        low,
        high,
        mid,
        found: null,
        comparisons,
        done: false,
        message: `values[${mid}] = ${value} é menor que ${target}: descarta a metade esquerda (low = ${mid + 1}).`,
      })
      low = mid + 1
    } else {
      steps.push({
        low,
        high,
        mid,
        found: null,
        comparisons,
        done: false,
        message: `values[${mid}] = ${value} é maior que ${target}: descarta a metade direita (high = ${mid - 1}).`,
      })
      high = mid - 1
    }
  }

  steps.push({
    low,
    high,
    mid: null,
    found: null,
    comparisons,
    done: true,
    message: `low (${low}) passou de high (${high}): ${target} não está no array.`,
  })
  return steps
}

/** Quantas comparações a busca linear faria no mesmo array (para comparar com a binária). */
export function linearSearchComparisons(values: readonly number[], target: number): number {
  const index = values.indexOf(target)
  return index === -1 ? values.length : index + 1
}
