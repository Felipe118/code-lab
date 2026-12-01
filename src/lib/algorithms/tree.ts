export interface TreeNode {
  readonly key: number
  readonly left: TreeNode | null
  readonly right: TreeNode | null
  /** Altura do nó: uma folha tem altura 1. */
  readonly height: number
}

export interface TreeOp {
  readonly type: 'insert' | 'delete'
  readonly key: number
}

export interface TreeStep {
  root: TreeNode | null
  /** Chaves visitadas desde a raiz até o nó atual. */
  path: number[]
  /** Nó em foco neste passo. */
  focus: number | null
  /** Nó em torno do qual houve rotação neste passo. */
  rotated: number | null
  /** Índice da operação na lista de entrada (-1 no passo inicial). */
  opIndex: number
  message: string
}

export type RotationKind = 'LL' | 'LR' | 'RR' | 'RL'

const heightOf = (node: TreeNode | null): number => (node ? node.height : 0)

function make(key: number, left: TreeNode | null, right: TreeNode | null): TreeNode {
  return { key, left, right, height: 1 + Math.max(heightOf(left), heightOf(right)) }
}

/** Altura da subárvore (árvore vazia = 0). */
export function treeHeight(node: TreeNode | null): number {
  return heightOf(node)
}

/** Altura da esquerda menos altura da direita. Em uma AVL, o valor fica sempre entre -1 e 1. */
export function balanceFactor(node: TreeNode | null): number {
  return node ? heightOf(node.left) - heightOf(node.right) : 0
}

export function inOrder(node: TreeNode | null): number[] {
  return node ? [...inOrder(node.left), node.key, ...inOrder(node.right)] : []
}

export function isAvl(node: TreeNode | null): boolean {
  if (!node) return true
  return Math.abs(balanceFactor(node)) <= 1 && isAvl(node.left) && isAvl(node.right)
}

function rotateRight(node: TreeNode): TreeNode {
  const pivot = node.left
  if (!pivot) return node
  return make(pivot.key, pivot.left, make(node.key, pivot.right, node.right))
}

function rotateLeft(node: TreeNode): TreeNode {
  const pivot = node.right
  if (!pivot) return node
  return make(pivot.key, make(node.key, node.left, pivot.left), pivot.right)
}

export function contains(node: TreeNode | null, key: number): boolean {
  let current = node
  while (current) {
    if (key === current.key) return true
    current = key < current.key ? current.left : current.right
  }
  return false
}

export function insertKey(node: TreeNode | null, key: number): TreeNode {
  if (!node) return make(key, null, null)
  if (key < node.key) return make(node.key, insertKey(node.left, key), node.right)
  if (key > node.key) return make(node.key, node.left, insertKey(node.right, key))
  return node
}

function minKey(node: TreeNode): number {
  let current = node
  while (current.left) current = current.left
  return current.key
}

export function removeKey(node: TreeNode | null, key: number): TreeNode | null {
  if (!node) return null
  if (key < node.key) return make(node.key, removeKey(node.left, key), node.right)
  if (key > node.key) return make(node.key, node.left, removeKey(node.right, key))
  if (!node.left) return node.right
  if (!node.right) return node.left
  const successor = minKey(node.right)
  return make(successor, node.left, removeKey(node.right, successor))
}

interface Rotation {
  node: TreeNode
  key: number
  kind: RotationKind
}

/** Corrige o nó desbalanceado mais profundo (se houver) com uma rotação simples ou dupla. */
function rebalanceOnce(node: TreeNode | null): Rotation | null {
  if (!node) return null

  const fromLeft = rebalanceOnce(node.left)
  if (fromLeft) return { ...fromLeft, node: make(node.key, fromLeft.node, node.right) }
  const fromRight = rebalanceOnce(node.right)
  if (fromRight) return { ...fromRight, node: make(node.key, node.left, fromRight.node) }

  const factor = balanceFactor(node)
  if (factor > 1 && node.left) {
    if (balanceFactor(node.left) < 0) {
      return { node: rotateRight(make(node.key, rotateLeft(node.left), node.right)), key: node.key, kind: 'LR' }
    }
    return { node: rotateRight(node), key: node.key, kind: 'LL' }
  }
  if (factor < -1 && node.right) {
    if (balanceFactor(node.right) > 0) {
      return { node: rotateLeft(make(node.key, node.left, rotateRight(node.right))), key: node.key, kind: 'RL' }
    }
    return { node: rotateLeft(node), key: node.key, kind: 'RR' }
  }
  return null
}

const ROTATION_TEXT: Record<RotationKind, string> = {
  LL: 'rotação simples à direita (esquerda-esquerda)',
  RR: 'rotação simples à esquerda (direita-direita)',
  LR: 'rotação dupla: esquerda no filho, depois direita no nó (esquerda-direita)',
  RL: 'rotação dupla: direita no filho, depois esquerda no nó (direita-esquerda)',
}

/**
 * Gera os passos de uma sequência de inserções e remoções em uma árvore binária de busca.
 * Com `balanced = true`, aplica rotações AVL depois de cada operação.
 */
export function treeSteps(ops: readonly TreeOp[], balanced: boolean): TreeStep[] {
  let root: TreeNode | null = null
  const steps: TreeStep[] = [
    { root: null, path: [], focus: null, rotated: null, opIndex: -1, message: 'Árvore vazia.' },
  ]

  ops.forEach((op, opIndex) => {
    const path: number[] = []
    let current: TreeNode | null = root
    let found: TreeNode | null = null

    // Descida: compara a chave com cada nó até achá-la ou cair em uma posição vazia.
    while (current) {
      path.push(current.key)
      if (op.key === current.key) {
        found = current
        break
      }
      const goLeft = op.key < current.key
      steps.push({
        root,
        path: [...path],
        focus: current.key,
        rotated: null,
        opIndex,
        message: `Compara ${op.key} com ${current.key}: ${goLeft ? 'menor, desce para a esquerda' : 'maior, desce para a direita'}.`,
      })
      current = goLeft ? current.left : current.right
    }

    if (op.type === 'insert') {
      if (found) {
        steps.push({
          root,
          path: [...path],
          focus: found.key,
          rotated: null,
          opIndex,
          message: `${op.key} já existe na árvore: nada a inserir (chaves repetidas são ignoradas).`,
        })
        return
      }
      root = insertKey(root, op.key)
      steps.push({
        root,
        path: [...path, op.key],
        focus: op.key,
        rotated: null,
        opIndex,
        message: path.length === 0 ? `${op.key} vira a raiz.` : `Posição vazia encontrada: ${op.key} entra como folha.`,
      })
    } else {
      if (!found) {
        steps.push({
          root,
          path: [...path],
          focus: null,
          rotated: null,
          opIndex,
          message: `${op.key} não está na árvore: nada a remover.`,
        })
        return
      }
      const children = (found.left ? 1 : 0) + (found.right ? 1 : 0)
      const successor = found.left && found.right ? minKey(found.right) : null
      root = removeKey(root, op.key)
      steps.push({
        root,
        path: [],
        focus: successor,
        rotated: null,
        opIndex,
        message:
          children === 0
            ? `${op.key} é folha: basta removê-lo.`
            : children === 1
              ? `${op.key} tem um filho: o filho ocupa o lugar dele.`
              : `${op.key} tem dois filhos: o sucessor ${successor} (menor chave da subárvore direita) toma o lugar dele.`,
      })
    }

    if (balanced) {
      let rotation = rebalanceOnce(root)
      while (rotation) {
        root = rotation.node
        steps.push({
          root,
          path: [],
          focus: null,
          rotated: rotation.key,
          opIndex,
          message: `Nó ${rotation.key} ficou desbalanceado (fator fora de -1..1): ${ROTATION_TEXT[rotation.kind]}.`,
        })
        rotation = rebalanceOnce(root)
      }
    }
  })

  return steps
}

export interface LayoutNode {
  key: number
  /** Coluna (posição na ordem crescente das chaves). */
  column: number
  /** Profundidade: a raiz é 0. */
  depth: number
  balance: number
}

export interface TreeLayout {
  nodes: LayoutNode[]
  edges: { from: number; to: number }[]
  columns: number
  depth: number
}

/** Posiciona os nós em uma grade: coluna pela ordem crescente, linha pela profundidade. */
export function layoutTree(root: TreeNode | null): TreeLayout {
  const nodes: LayoutNode[] = []
  const edges: { from: number; to: number }[] = []
  let column = 0
  let maxDepth = 0

  function visit(node: TreeNode | null, depth: number): void {
    if (!node) return
    visit(node.left, depth + 1)
    nodes.push({ key: node.key, column, depth, balance: balanceFactor(node) })
    column += 1
    maxDepth = Math.max(maxDepth, depth)
    if (node.left) edges.push({ from: node.key, to: node.left.key })
    if (node.right) edges.push({ from: node.key, to: node.right.key })
    visit(node.right, depth + 1)
  }

  visit(root, 0)
  return { nodes, edges, columns: column, depth: root ? maxDepth + 1 : 0 }
}
