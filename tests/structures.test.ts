import { describe, expect, it } from 'vitest'
import { bucketIndex, hashCode, hashTableSteps } from '../src/lib/algorithms/hashTable'
import {
  inOrder,
  insertKey,
  isAvl,
  layoutTree,
  removeKey,
  treeHeight,
  treeSteps,
  type TreeNode,
  type TreeOp,
} from '../src/lib/algorithms/tree'
import { heapSteps, isMinHeap, type HeapOp } from '../src/lib/algorithms/heap'
import { linkedListSteps } from '../src/lib/algorithms/linkedList'

const inserts = (keys: number[]): TreeOp[] => keys.map((key) => ({ type: 'insert', key }))

function last<T>(items: readonly T[]): T {
  const item = items[items.length - 1]
  if (item === undefined) throw new Error('lista vazia')
  return item
}

describe('hashTableSteps', () => {
  it('calcula o balde de forma determinística e dentro do intervalo', () => {
    expect(hashCode('abc')).toBe(hashCode('abc'))
    for (const key of ['a', 'banana', 'maçã', '']) expect(bucketIndex(key, 8)).toBeLessThan(8)
  })

  it('guarda todas as chaves distintas e ignora repetidas', () => {
    const steps = hashTableSteps(['a', 'b', 'c', 'a'], { capacity: 16, maxLoadFactor: Infinity })
    const final = last(steps)
    expect(final.size).toBe(3)
    expect(final.buckets.flat().sort()).toEqual(['a', 'b', 'c'])
  })

  it('marca colisão quando o balde já está ocupado', () => {
    const steps = hashTableSteps(['a', 'b', 'c', 'd', 'e', 'f'], { capacity: 1, maxLoadFactor: Infinity })
    expect(steps.filter((s) => s.collision)).toHaveLength(5)
    expect(last(steps).buckets[0]).toHaveLength(6)
  })

  it('dobra a capacidade e redistribui as chaves quando o fator de carga passa do limite', () => {
    const steps = hashTableSteps(['a', 'b', 'c', 'd'], { capacity: 4, maxLoadFactor: 0.75 })
    const final = last(steps)
    expect(steps.some((s) => s.resized)).toBe(true)
    expect(final.capacity).toBe(8)
    expect(final.buckets.flat().sort()).toEqual(['a', 'b', 'c', 'd'])
    final.buckets.forEach((bucket, i) => bucket.forEach((key) => expect(bucketIndex(key, final.capacity)).toBe(i)))
  })

  it('nunca redimensiona com limite infinito', () => {
    const final = last(hashTableSteps(['a', 'b', 'c', 'd', 'e', 'f', 'g'], { capacity: 2, maxLoadFactor: Infinity }))
    expect(final.capacity).toBe(2)
    expect(final.loadFactor).toBeCloseTo(3.5)
  })
})

describe('árvore binária de busca', () => {
  it('mantém a ordem crescente ao inserir e remover', () => {
    let root: TreeNode | null = null
    for (const key of [50, 30, 70, 20, 40, 60, 80]) root = insertKey(root, key)
    expect(inOrder(root)).toEqual([20, 30, 40, 50, 60, 70, 80])
    root = removeKey(root, 50)
    expect(inOrder(root)).toEqual([20, 30, 40, 60, 70, 80])
    root = removeKey(root, 20)
    root = removeKey(root, 999)
    expect(inOrder(root)).toEqual([30, 40, 60, 70, 80])
  })

  it('degenera em lista quando as chaves chegam em ordem crescente (sem balanceamento)', () => {
    const final = last(treeSteps(inserts([1, 2, 3, 4, 5, 6, 7]), false))
    expect(treeHeight(final.root)).toBe(7)
    expect(final.rotated).toBeNull()
  })

  it('mantém altura logarítmica com rotações AVL na mesma sequência', () => {
    const steps = treeSteps(inserts([1, 2, 3, 4, 5, 6, 7]), true)
    const final = last(steps)
    expect(treeHeight(final.root)).toBe(3)
    expect(isAvl(final.root)).toBe(true)
    expect(inOrder(final.root)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(steps.some((s) => s.rotated !== null)).toBe(true)
  })

  it('resolve os quatro casos de rotação (LL, RR, LR, RL)', () => {
    for (const keys of [[3, 2, 1], [1, 2, 3], [3, 1, 2], [1, 3, 2]]) {
      const final = last(treeSteps(inserts(keys), true))
      expect(final.root?.key, keys.join()).toBe(2)
      expect(treeHeight(final.root)).toBe(2)
    }
  })

  it('continua AVL depois de remoções e preserva as chaves restantes', () => {
    const ops: TreeOp[] = [
      ...inserts([10, 20, 30, 40, 50, 25, 5, 15]),
      { type: 'delete', key: 5 },
      { type: 'delete', key: 15 },
      { type: 'delete', key: 10 },
    ]
    const final = last(treeSteps(ops, true))
    expect(isAvl(final.root)).toBe(true)
    expect(inOrder(final.root)).toEqual([20, 25, 30, 40, 50])
  })

  it('ignora chaves repetidas e remoção de chave inexistente', () => {
    const final = last(treeSteps([...inserts([2, 1, 3, 2]), { type: 'delete', key: 99 }], false))
    expect(inOrder(final.root)).toEqual([1, 2, 3])
    expect(final.message).toContain('não está')
  })

  it('posiciona os nós em colunas pela ordem crescente', () => {
    const final = last(treeSteps(inserts([2, 1, 3]), false))
    const layout = layoutTree(final.root)
    expect(layout.nodes.map((n) => [n.key, n.column, n.depth])).toEqual([
      [1, 0, 1],
      [2, 1, 0],
      [3, 2, 1],
    ])
    expect(layout.edges).toHaveLength(2)
    expect(layoutTree(null)).toEqual({ nodes: [], edges: [], columns: 0, depth: 0 })
  })
})

describe('heapSteps', () => {
  const insertAll = (values: number[]): HeapOp[] => values.map((value) => ({ type: 'insert', value }))

  it('mantém a propriedade do min-heap a cada operação concluída', () => {
    const steps = heapSteps(insertAll([9, 4, 7, 1, 8, 2, 6]))
    expect(isMinHeap(last(steps).values)).toBe(true)
    expect(last(steps).values[0]).toBe(1)
  })

  it('extrai os valores em ordem crescente', () => {
    const ops: HeapOp[] = [...insertAll([5, 3, 8, 1, 9, 2]), ...Array.from({ length: 6 }, () => ({ type: 'extract' }) as const)]
    const removed = heapSteps(ops)
      .map((s) => s.removed)
      .filter((value): value is number => value !== null)
    expect(removed).toEqual([1, 2, 3, 5, 8, 9])
  })

  it('avisa quando extrai de um heap vazio', () => {
    expect(last(heapSteps([{ type: 'extract' }])).message).toContain('vazio')
  })

  it('conta comparações e marca trocas', () => {
    const steps = heapSteps(insertAll([3, 2, 1]))
    expect(steps.some((s) => s.swapped)).toBe(true)
    expect(last(steps).comparisons).toBeGreaterThan(0)
  })
})

describe('linkedListSteps', () => {
  it('inserir no início não percorre nenhum nó', () => {
    const steps = linkedListSteps([
      { type: 'pushFront', value: 1 },
      { type: 'pushFront', value: 2 },
    ])
    expect(last(steps).values).toEqual([2, 1])
    expect(last(steps).visited).toBe(0)
  })

  it('inserir no fim percorre a lista toda', () => {
    const steps = linkedListSteps([
      { type: 'pushBack', value: 1 },
      { type: 'pushBack', value: 2 },
      { type: 'pushBack', value: 3 },
      { type: 'pushBack', value: 4 },
    ])
    expect(last(steps).values).toEqual([1, 2, 3, 4])
    expect(last(steps).visited).toBe(3)
  })

  it('remove o valor encontrado e informa quando ele não existe', () => {
    const base = [
      { type: 'pushBack', value: 1 },
      { type: 'pushBack', value: 2 },
      { type: 'pushBack', value: 3 },
    ] as const
    expect(last(linkedListSteps([...base, { type: 'remove', value: 2 }])).values).toEqual([1, 3])
    expect(last(linkedListSteps([...base, { type: 'remove', value: 1 }])).values).toEqual([2, 3])
    const missing = last(linkedListSteps([...base, { type: 'remove', value: 9 }]))
    expect(missing.values).toEqual([1, 2, 3])
    expect(missing.message).toContain('não está')
  })

  it('busca informa a posição e quantos nós foram visitados', () => {
    const steps = linkedListSteps([
      { type: 'pushBack', value: 5 },
      { type: 'pushBack', value: 6 },
      { type: 'pushBack', value: 7 },
      { type: 'find', value: 7 },
    ])
    const final = last(steps)
    expect(final.found).toBe(2)
    expect(final.visited).toBe(3)
  })
})
