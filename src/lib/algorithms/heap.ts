export type HeapOp = { type: 'insert'; value: number } | { type: 'extract' }

export interface HeapStep {
  /** Conteúdo do array que guarda o heap neste passo. */
  values: number[]
  /** Índices em destaque (os elementos comparados ou trocados). */
  active: number[]
  swapped: boolean
  /** Valor removido da raiz, quando a operação é uma extração. */
  removed: number | null
  /** Comparações feitas até aqui, somando todas as operações. */
  comparisons: number
  opIndex: number
  message: string
}

export const parentOf = (i: number): number => Math.floor((i - 1) / 2)
export const leftOf = (i: number): number => 2 * i + 1
export const rightOf = (i: number): number => 2 * i + 2

/** Verifica a propriedade do min-heap: todo pai é menor ou igual aos filhos. */
export function isMinHeap(values: readonly number[]): boolean {
  return values.every((value, i) => i === 0 || values[parentOf(i)] <= value)
}

/** Gera os passos de inserções e extrações do mínimo em um min-heap. */
export function heapSteps(ops: readonly HeapOp[]): HeapStep[] {
  const a: number[] = []
  let comparisons = 0
  const steps: HeapStep[] = []

  function snap(opIndex: number, active: number[], swapped: boolean, message: string, removed: number | null = null): void {
    steps.push({ values: [...a], active, swapped, removed, comparisons, opIndex, message })
  }

  function swap(i: number, j: number): void {
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }

  snap(-1, [], false, 'Heap vazio. A raiz (índice 0) sempre guarda o menor valor.')

  ops.forEach((op, opIndex) => {
    if (op.type === 'insert') {
      a.push(op.value)
      let i = a.length - 1
      snap(opIndex, [i], false, `Insere ${op.value} na primeira posição livre (índice ${i}), o fim do array.`)

      while (i > 0) {
        const p = parentOf(i)
        comparisons += 1
        if (a[i] < a[p]) {
          const child = a[i]
          const parent = a[p]
          swap(i, p)
          snap(opIndex, [p, i], true, `${child} é menor que o pai ${parent}: troca de lugar (sobe).`)
          i = p
        } else {
          snap(opIndex, [i, p], false, `${a[i]} não é menor que o pai ${a[p]}: a propriedade do heap vale, para.`)
          return
        }
      }
      snap(opIndex, [0], false, `${a[0]} chegou à raiz: é o menor valor do heap.`)
      return
    }

    // extract
    if (a.length === 0) {
      snap(opIndex, [], false, 'O heap está vazio: nada a extrair.')
      return
    }
    const top = a[0]
    const last = a.pop()
    if (last === undefined || a.length === 0) {
      snap(opIndex, [], false, `Extrai ${top}. O heap fica vazio.`, top)
      return
    }
    a[0] = last
    snap(opIndex, [0], false, `Extrai a raiz ${top}. O último elemento (${last}) vai para a raiz para manter o array sem buracos.`, top)

    let i = 0
    for (;;) {
      const l = leftOf(i)
      const r = rightOf(i)
      let smallest = i
      if (l < a.length) {
        comparisons += 1
        if (a[l] < a[smallest]) smallest = l
      }
      if (r < a.length) {
        comparisons += 1
        if (a[r] < a[smallest]) smallest = r
      }
      if (smallest === i) {
        snap(opIndex, [i], false, `${a[i]} não é maior que nenhum filho: o heap está restaurado.`)
        return
      }
      const moved = a[i]
      const child = a[smallest]
      swap(i, smallest)
      snap(opIndex, [i, smallest], true, `${moved} é maior que o menor filho ${child}: troca de lugar (desce).`)
      i = smallest
    }
  })

  return steps
}
