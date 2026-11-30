import { describe, expect, it } from 'vitest'
import {
  bfsSteps,
  dfsSteps,
  dijkstraSteps,
  neighbors,
  pathTo,
  SAMPLE_GRAPH,
  type Graph,
  type GraphStep,
} from '../src/lib/algorithms/graph'

function last(steps: GraphStep[]): GraphStep {
  return steps[steps.length - 1]
}

/** Referência independente: Bellman-Ford. */
function bellmanFord(graph: Graph, start: string): Record<string, number> {
  const dist: Record<string, number> = Object.fromEntries(graph.nodes.map((n) => [n, Infinity]))
  dist[start] = 0
  for (let round = 0; round < graph.nodes.length; round++) {
    for (const { from, to, weight } of graph.edges) {
      if (dist[from] + weight < dist[to]) dist[to] = dist[from] + weight
      if (dist[to] + weight < dist[from]) dist[from] = dist[to] + weight
    }
  }
  return dist
}

/** Referência independente: distância em número de arestas. */
function hopDistance(graph: Graph, start: string): Record<string, number> {
  const dist: Record<string, number> = { [start]: 0 }
  const queue = [start]
  for (let i = 0; i < queue.length; i++) {
    for (const { node } of neighbors(graph, queue[i])) {
      if (!(node in dist)) {
        dist[node] = dist[queue[i]] + 1
        queue.push(node)
      }
    }
  }
  return dist
}

const disconnected: Graph = {
  nodes: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B', weight: 3 },
    { from: 'C', to: 'D', weight: 1 },
  ],
}

describe('neighbors', () => {
  it('devolve vizinhos nos dois sentidos e em ordem alfabética', () => {
    expect(neighbors(SAMPLE_GRAPH, 'C').map((n) => n.node)).toEqual(['A', 'B', 'D', 'E'])
  })
})

describe('bfsSteps', () => {
  it('visita em camadas, na ordem alfabética dos vizinhos', () => {
    expect(last(bfsSteps(SAMPLE_GRAPH, 'A')).visited).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
  })

  it('a árvore de pais dá o menor número de arestas até cada vértice', () => {
    const final = last(bfsSteps(SAMPLE_GRAPH, 'A'))
    const expected = hopDistance(SAMPLE_GRAPH, 'A')
    for (const node of SAMPLE_GRAPH.nodes) {
      expect(pathTo(final.parent, 'A', node).length - 1).toBe(expected[node])
    }
  })

  it('visita cada vértice alcançável uma única vez e ignora os inalcançáveis', () => {
    const { visited } = last(bfsSteps(disconnected, 'A'))
    expect(visited).toEqual(['A', 'B'])
  })

  it('a fila nunca contém vértices repetidos', () => {
    for (const step of bfsSteps(SAMPLE_GRAPH, 'D')) {
      expect(new Set(step.frontier).size).toBe(step.frontier.length)
    }
  })

  it('rejeita vértice inicial inexistente', () => {
    expect(() => bfsSteps(SAMPLE_GRAPH, 'Z')).toThrow(/inexistente/)
  })
})

describe('dfsSteps', () => {
  it('visita em profundidade seguindo a ordem alfabética', () => {
    expect(last(dfsSteps(SAMPLE_GRAPH, 'A')).visited).toEqual(['A', 'B', 'C', 'D', 'E', 'G', 'F', 'H'])
  })

  it('visita cada vértice alcançável exatamente uma vez', () => {
    const { visited } = last(dfsSteps(SAMPLE_GRAPH, 'H'))
    expect([...visited].sort()).toEqual([...SAMPLE_GRAPH.nodes])
  })

  it('a pilha de recursão sempre forma um caminho de arestas do grafo e termina vazia', () => {
    const steps = dfsSteps(SAMPLE_GRAPH, 'A')
    for (const step of steps) {
      for (let i = 1; i < step.frontier.length; i++) {
        const linked = neighbors(SAMPLE_GRAPH, step.frontier[i - 1]).some((n) => n.node === step.frontier[i])
        expect(linked).toBe(true)
      }
    }
    expect(last(steps).frontier).toEqual([])
  })

  it('só alcança o componente conexo do início', () => {
    expect(last(dfsSteps(disconnected, 'C')).visited).toEqual(['C', 'D'])
  })
})

describe('dijkstraSteps', () => {
  it('calcula as mesmas distâncias que o Bellman-Ford a partir de qualquer vértice', () => {
    for (const start of SAMPLE_GRAPH.nodes) {
      expect(last(dijkstraSteps(SAMPLE_GRAPH, start)).dist).toEqual(bellmanFord(SAMPLE_GRAPH, start))
    }
  })

  it('a menor distância de A até H é 15, pelo caminho A-C-B-D-E-G-H', () => {
    const final = last(dijkstraSteps(SAMPLE_GRAPH, 'A'))
    expect(final.dist?.H).toBe(15)
    expect(pathTo(final.parent, 'A', 'H')).toEqual(['A', 'C', 'B', 'D', 'E', 'G', 'H'])
  })

  it('o caminho direto A-B (4) perde para o caminho por C (3)', () => {
    expect(last(dijkstraSteps(SAMPLE_GRAPH, 'A')).dist?.B).toBe(3)
  })

  it('processa os vértices em ordem não decrescente de distância', () => {
    const final = last(dijkstraSteps(SAMPLE_GRAPH, 'A'))
    const distances = final.visited.map((node) => final.dist?.[node] ?? Infinity)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
  })

  it('mantém infinito para vértices inalcançáveis', () => {
    const final = last(dijkstraSteps(disconnected, 'A'))
    expect(final.dist).toEqual({ A: 0, B: 3, C: Infinity, D: Infinity })
  })

  it('nunca aumenta uma distância ao longo dos passos', () => {
    const steps = dijkstraSteps(SAMPLE_GRAPH, 'A')
    for (let i = 1; i < steps.length; i++) {
      for (const node of SAMPLE_GRAPH.nodes) {
        expect(steps[i].dist?.[node] ?? Infinity).toBeLessThanOrEqual(steps[i - 1].dist?.[node] ?? Infinity)
      }
    }
  })
})

describe('pathTo', () => {
  it('devolve só a origem quando o alvo é a própria origem', () => {
    expect(pathTo({ A: null }, 'A', 'A')).toEqual(['A'])
  })

  it('devolve lista vazia para vértice não alcançado', () => {
    expect(pathTo({ A: null, B: null }, 'A', 'B')).toEqual([])
  })
})
