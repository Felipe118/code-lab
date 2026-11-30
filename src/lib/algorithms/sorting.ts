export type SortAlgorithm = 'bubble' | 'insertion' | 'merge' | 'quick'

export type SortStepKind = 'start' | 'compare' | 'swap' | 'write' | 'mark' | 'done'

export interface SortStep {
  /** Estado do array exibido neste passo. */
  array: number[]
  /** Posições em destaque (comparadas, trocadas ou escritas). */
  active: number[]
  kind: SortStepKind
  /** Posições já definitivas (no insertion sort: o prefixo já ordenado). */
  sorted: number[]
  /** Intervalo em foco (merge e quick sort). */
  range: [number, number] | null
  /** Posição do pivô (quick sort). */
  pivot: number | null
  comparisons: number
  /** Trocas (bubble, insertion, quick) ou escritas (merge). */
  moves: number
  message: string
}

interface StepOptions {
  array?: readonly number[]
  range?: [number, number] | null
  pivot?: number | null
}

/** Acumula passos com cópias do estado, para cada passo ser um retrato independente. */
class Recorder {
  readonly steps: SortStep[] = []
  readonly sorted = new Set<number>()
  comparisons = 0
  moves = 0

  constructor(readonly array: number[]) {}

  push(kind: SortStepKind, active: number[], message: string, options: StepOptions = {}): void {
    this.steps.push({
      array: [...(options.array ?? this.array)],
      active: [...active],
      kind,
      sorted: [...this.sorted].sort((a, b) => a - b),
      range: options.range ?? null,
      pivot: options.pivot ?? null,
      comparisons: this.comparisons,
      moves: this.moves,
      message,
    })
  }

  swap(i: number, j: number): void {
    ;[this.array[i], this.array[j]] = [this.array[j], this.array[i]]
    this.moves += 1
  }

  finish(): SortStep[] {
    for (let i = 0; i < this.array.length; i++) this.sorted.add(i)
    this.push('done', [], 'Array ordenado.')
    return this.steps
  }
}

export function bubbleSortSteps(values: readonly number[]): SortStep[] {
  const a = [...values]
  const rec = new Recorder(a)
  rec.push('start', [], 'Array inicial. A cada passada, o maior elemento restante "sobe" até o fim.')

  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      rec.comparisons += 1
      rec.push('compare', [j, j + 1], `Compara ${a[j]} com ${a[j + 1]}.`)
      if (a[j] > a[j + 1]) {
        const left = a[j]
        const right = a[j + 1]
        rec.swap(j, j + 1)
        swapped = true
        rec.push('swap', [j, j + 1], `${left} é maior que ${right}: troca de lugar.`)
      }
    }
    rec.sorted.add(end)
    if (!swapped) {
      for (let k = 0; k < end; k++) rec.sorted.add(k)
      rec.push('mark', [], 'Nenhuma troca nesta passada: o restante já está ordenado, pode parar.')
      break
    }
    rec.push('mark', [end], `Fim da passada: ${a[end]} chegou à posição ${end}, que é a definitiva.`)
  }
  return rec.finish()
}

export function insertionSortSteps(values: readonly number[]): SortStep[] {
  const a = [...values]
  const rec = new Recorder(a)
  rec.push('start', [], 'Array inicial. A parte da esquerda (em verde) é a que já está ordenada.')
  if (a.length > 0) rec.sorted.add(0)

  for (let i = 1; i < a.length; i++) {
    rec.push('mark', [i], `Pega ${a[i]} para inserir na parte ordenada (posições 0 a ${i - 1}).`)
    let j = i
    while (j > 0) {
      rec.comparisons += 1
      rec.push('compare', [j - 1, j], `Compara ${a[j - 1]} com ${a[j]}.`)
      if (a[j - 1] <= a[j]) break
      const left = a[j - 1]
      const moving = a[j]
      rec.swap(j - 1, j)
      rec.push('swap', [j - 1, j], `${left} é maior que ${moving}: ${moving} anda uma posição para a esquerda.`)
      j -= 1
    }
    rec.sorted.add(i)
  }
  return rec.finish()
}

export function mergeSortSteps(values: readonly number[]): SortStep[] {
  const a = [...values]
  const rec = new Recorder(a)
  rec.push('start', [], 'Array inicial. O merge sort divide ao meio, ordena cada metade e junta.')

  function merge(lo: number, mid: number, hi: number): void {
    const left = a.slice(lo, mid + 1)
    const right = a.slice(mid + 1, hi + 1)
    const out: number[] = []
    let i = 0
    let j = 0
    const range: [number, number] = [lo, hi]

    // Retrato do intervalo durante a junção: saída já montada, depois o que resta de cada metade.
    const display = (): number[] => {
      const shown = [...a]
      shown.splice(lo, hi - lo + 1, ...out, ...left.slice(i), ...right.slice(j))
      return shown
    }

    while (i < left.length && j < right.length) {
      const leftPos = lo + out.length
      const rightPos = leftPos + (left.length - i)
      rec.comparisons += 1
      rec.push('compare', [leftPos, rightPos], `Compara ${left[i]} (início da metade esquerda) com ${right[j]} (início da direita).`, {
        array: display(),
        range,
      })
      const takeLeft = left[i] <= right[j]
      const value = takeLeft ? left[i++] : right[j++]
      out.push(value)
      rec.moves += 1
      rec.push('write', [lo + out.length - 1], `${value} é o menor: vai para a posição ${lo + out.length - 1} do resultado.`, {
        array: display(),
        range,
      })
    }

    const rest = i < left.length ? left.slice(i) : right.slice(j)
    if (rest.length > 0) {
      const first = lo + out.length
      out.push(...rest)
      i = left.length
      j = right.length
      rec.moves += rest.length
      rec.push(
        'write',
        rest.map((_, k) => first + k),
        `Uma das metades acabou: copia o resto (${rest.join(', ')}) sem precisar comparar.`,
        { array: display(), range },
      )
    }
    for (let k = 0; k < out.length; k++) a[lo + k] = out[k]
  }

  function sort(lo: number, hi: number): void {
    if (lo >= hi) return
    const mid = lo + Math.floor((hi - lo) / 2)
    rec.push('mark', [], `Divide as posições ${lo} a ${hi} ao meio (${lo}..${mid} e ${mid + 1}..${hi}).`, { range: [lo, hi] })
    sort(lo, mid)
    sort(mid + 1, hi)
    merge(lo, mid, hi)
  }

  sort(0, a.length - 1)
  return rec.finish()
}

export function quickSortSteps(values: readonly number[]): SortStep[] {
  const a = [...values]
  const rec = new Recorder(a)
  rec.push('start', [], 'Array inicial. O quick sort escolhe um pivô e separa os menores dos maiores. Aqui o pivô é o último elemento.')

  function sort(lo: number, hi: number): void {
    if (lo > hi) return
    if (lo === hi) {
      rec.sorted.add(lo)
      rec.push('mark', [lo], `Intervalo com um elemento só: ${a[lo]} já está no lugar.`, { range: [lo, hi] })
      return
    }

    const range: [number, number] = [lo, hi]
    const pivotValue = a[hi]
    rec.push('mark', [hi], `Pivô = ${pivotValue} (último do intervalo ${lo}..${hi}).`, { range, pivot: hi })

    let boundary = lo // tudo antes de `boundary` é menor que o pivô
    for (let j = lo; j < hi; j++) {
      rec.comparisons += 1
      rec.push('compare', [j, hi], `${a[j]} é menor que o pivô ${pivotValue}?`, { range, pivot: hi })
      if (a[j] < pivotValue) {
        if (boundary !== j) {
          const moved = a[j]
          rec.swap(boundary, j)
          rec.push('swap', [boundary, j], `Sim: leva ${moved} para o lado dos menores (posição ${boundary}).`, { range, pivot: hi })
        }
        boundary += 1
      }
    }

    if (boundary !== hi) {
      rec.swap(boundary, hi)
      rec.push('swap', [boundary, hi], `Coloca o pivô ${pivotValue} entre menores e maiores (posição ${boundary}).`, { range, pivot: boundary })
    }
    rec.sorted.add(boundary)
    rec.push('mark', [boundary], `O pivô ${pivotValue} está na posição final ${boundary}. Falta ordenar os dois lados.`, { range, pivot: boundary })

    sort(lo, boundary - 1)
    sort(boundary + 1, hi)
  }

  sort(0, a.length - 1)
  return rec.finish()
}

export const SORT_ALGORITHMS: ReadonlyArray<{
  id: SortAlgorithm
  label: string
  steps: (values: readonly number[]) => SortStep[]
}> = [
  { id: 'bubble', label: 'Bubble sort', steps: bubbleSortSteps },
  { id: 'insertion', label: 'Insertion sort', steps: insertionSortSteps },
  { id: 'merge', label: 'Merge sort', steps: mergeSortSteps },
  { id: 'quick', label: 'Quick sort', steps: quickSortSteps },
]

export function sortSteps(algorithm: SortAlgorithm, values: readonly number[]): SortStep[] {
  const found = SORT_ALGORITHMS.find((item) => item.id === algorithm)
  return found ? found.steps(values) : []
}

/** Gerador pseudoaleatório determinístico (mulberry32), para os exemplos serem reproduzíveis. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type InputKind = 'random' | 'sorted' | 'reversed'

/** Permutação de 1..size no formato pedido. */
export function makeSortInput(kind: InputKind, size: number, seed: number): number[] {
  const values = Array.from({ length: size }, (_, i) => i + 1)
  if (kind === 'sorted') return values
  if (kind === 'reversed') return values.reverse()
  const random = seededRandom(seed)
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}
