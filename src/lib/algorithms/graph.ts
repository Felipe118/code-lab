export interface GraphEdge {
  from: string
  to: string
  weight: number
}

/** Grafo não direcionado e ponderado. Nos algoritmos sem peso (BFS, DFS) o peso é ignorado. */
export interface Graph {
  nodes: readonly string[]
  edges: readonly GraphEdge[]
}

export type GraphStepKind = 'start' | 'visit' | 'examine' | 'backtrack' | 'done'

export interface GraphStep {
  kind: GraphStepKind
  /** Vértice em processamento. */
  current: string | null
  /** Aresta examinada neste passo. */
  edge: [string, string] | null
  /** Vértices já processados, na ordem em que foram. */
  visited: string[]
  /** Fila (BFS), pilha de recursão (DFS) ou fronteira por distância (Dijkstra). */
  frontier: string[]
  /** Distâncias (só no Dijkstra; Infinity = ainda não alcançado). */
  dist: Record<string, number> | null
  /** Quem descobriu cada vértice. */
  parent: Record<string, string | null>
  message: string
}

/**
 * Grafo de exemplo usado nas lições e visualizações.
 * Caminho mais curto de A até H: A-C-B-D-E-G-H, com custo 15.
 */
export const SAMPLE_GRAPH: Graph = {
  nodes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  edges: [
    { from: 'A', to: 'B', weight: 4 },
    { from: 'A', to: 'C', weight: 2 },
    { from: 'B', to: 'C', weight: 1 },
    { from: 'B', to: 'D', weight: 5 },
    { from: 'C', to: 'D', weight: 8 },
    { from: 'C', to: 'E', weight: 10 },
    { from: 'D', to: 'E', weight: 2 },
    { from: 'D', to: 'F', weight: 6 },
    { from: 'E', to: 'G', weight: 3 },
    { from: 'F', to: 'G', weight: 1 },
    { from: 'F', to: 'H', weight: 5 },
    { from: 'G', to: 'H', weight: 2 },
  ],
}

export interface Neighbor {
  node: string
  weight: number
}

/** Vizinhos de um vértice, em ordem alfabética (deixa a ordem de visita previsível). */
export function neighbors(graph: Graph, node: string): Neighbor[] {
  const result: Neighbor[] = []
  for (const edge of graph.edges) {
    if (edge.from === node) result.push({ node: edge.to, weight: edge.weight })
    else if (edge.to === node) result.push({ node: edge.from, weight: edge.weight })
  }
  return result.sort((a, b) => a.node.localeCompare(b.node))
}

function assertNode(graph: Graph, node: string): void {
  if (!graph.nodes.includes(node)) throw new Error(`Vértice inexistente: ${node}`)
}

function emptyParents(graph: Graph): Record<string, string | null> {
  return Object.fromEntries(graph.nodes.map((node) => [node, null]))
}

export function bfsSteps(graph: Graph, start: string): GraphStep[] {
  assertNode(graph, start)
  const steps: GraphStep[] = []
  const parent = emptyParents(graph)
  const discovered = new Set([start])
  const queue = [start]
  const visited: string[] = []

  const push = (kind: GraphStepKind, current: string | null, edge: [string, string] | null, message: string, head: number): void => {
    steps.push({
      kind,
      current,
      edge,
      visited: [...visited],
      frontier: queue.slice(head),
      dist: null,
      parent: { ...parent },
      message,
    })
  }

  push('start', null, null, `Começa em ${start}: ele entra na fila.`, 0)

  for (let head = 0; head < queue.length; head++) {
    const u = queue[head]
    visited.push(u)
    push('visit', u, null, `Tira ${u} da frente da fila e o visita.`, head + 1)

    for (const { node: v } of neighbors(graph, u)) {
      if (discovered.has(v)) {
        push('examine', u, [u, v], `${v} já foi descoberto: ignora.`, head + 1)
      } else {
        discovered.add(v)
        parent[v] = u
        queue.push(v)
        push('examine', u, [u, v], `${v} é novo: entra no fim da fila.`, head + 1)
      }
    }
  }

  push('done', null, null, `Fim. Ordem de visita: ${visited.join(', ')}.`, queue.length)
  return steps
}

export function dfsSteps(graph: Graph, start: string): GraphStep[] {
  assertNode(graph, start)
  const steps: GraphStep[] = []
  const parent = emptyParents(graph)
  const seen = new Set<string>()
  const visited: string[] = []
  const stack: string[] = []

  const push = (kind: GraphStepKind, current: string | null, edge: [string, string] | null, message: string): void => {
    steps.push({
      kind,
      current,
      edge,
      visited: [...visited],
      frontier: [...stack],
      dist: null,
      parent: { ...parent },
      message,
    })
  }

  push('start', null, null, `Começa em ${start}.`)

  function visit(u: string): void {
    seen.add(u)
    visited.push(u)
    stack.push(u)
    push('visit', u, null, `Entra em ${u} (chamada recursiva).`)

    for (const { node: v } of neighbors(graph, u)) {
      if (seen.has(v)) {
        push('examine', u, [u, v], `${v} já foi visitado: ignora.`)
      } else {
        parent[v] = u
        push('examine', u, [u, v], `${v} é novo: desce para ${v}.`)
        visit(v)
      }
    }

    stack.pop()
    push('backtrack', u, null, stack.length > 0 ? `${u} não tem mais vizinhos novos: volta para ${stack[stack.length - 1]}.` : `${u} terminou.`)
  }

  visit(start)
  push('done', null, null, `Fim. Ordem de visita: ${visited.join(', ')}.`)
  return steps
}

export function dijkstraSteps(graph: Graph, start: string): GraphStep[] {
  assertNode(graph, start)
  const steps: GraphStep[] = []
  const parent = emptyParents(graph)
  const dist: Record<string, number> = Object.fromEntries(graph.nodes.map((node) => [node, Infinity]))
  dist[start] = 0
  const settled = new Set<string>()
  const visited: string[] = []

  const frontier = (): string[] =>
    graph.nodes
      .filter((node) => !settled.has(node) && Number.isFinite(dist[node]))
      .sort((a, b) => dist[a] - dist[b] || a.localeCompare(b))

  const push = (kind: GraphStepKind, current: string | null, edge: [string, string] | null, message: string): void => {
    steps.push({
      kind,
      current,
      edge,
      visited: [...visited],
      frontier: frontier(),
      dist: { ...dist },
      parent: { ...parent },
      message,
    })
  }

  push('start', null, null, `Distância de ${start} até ele mesmo é 0. Todos os outros começam em infinito.`)

  for (;;) {
    const [u] = frontier()
    if (u === undefined) break

    settled.add(u)
    visited.push(u)
    push('visit', u, null, `${u} tem a menor distância provisória (${dist[u]}): essa distância é definitiva.`)

    for (const { node: v, weight } of neighbors(graph, u)) {
      if (settled.has(v)) {
        push('examine', u, [u, v], `${v} já está definitivo: ignora.`)
        continue
      }
      const candidate = dist[u] + weight
      if (candidate < dist[v]) {
        const before = dist[v]
        dist[v] = candidate
        parent[v] = u
        push(
          'examine',
          u,
          [u, v],
          `Por ${u}, chega em ${v} com ${dist[u]} + ${weight} = ${candidate}` + (Number.isFinite(before) ? ` (antes era ${before}): atualiza.` : ': primeira distância conhecida.'),
        )
      } else {
        push('examine', u, [u, v], `Por ${u}, chegaria em ${v} com ${candidate}, que não melhora ${dist[v]}: mantém.`)
      }
    }
  }

  push('done', null, null, 'Fim: todas as distâncias alcançáveis estão definitivas.')
  return steps
}

export type GraphAlgorithm = 'bfs' | 'dfs' | 'dijkstra'

export function graphSteps(algorithm: GraphAlgorithm, graph: Graph, start: string): GraphStep[] {
  if (algorithm === 'bfs') return bfsSteps(graph, start)
  if (algorithm === 'dfs') return dfsSteps(graph, start)
  return dijkstraSteps(graph, start)
}

/** Caminho da origem até `target` seguindo os pais; vazio se o vértice não foi alcançado. */
export function pathTo(parent: Readonly<Record<string, string | null>>, start: string, target: string): string[] {
  const path: string[] = []
  let node: string | null = target
  while (node !== null && !path.includes(node)) {
    path.unshift(node)
    if (node === start) return path
    node = parent[node] ?? null
  }
  return []
}
