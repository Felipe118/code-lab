<script lang="ts">
let sequence = 0
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { graphSteps, pathTo, SAMPLE_GRAPH, type GraphAlgorithm } from '@/lib/algorithms/graph'

const props = withDefaults(defineProps<{ algorithm?: GraphAlgorithm; start?: string; target?: string }>(), {
  algorithm: 'bfs',
  start: 'A',
  target: 'H',
})

const POSITIONS: Record<string, { x: number; y: number }> = {
  A: { x: 60, y: 150 },
  B: { x: 170, y: 60 },
  C: { x: 170, y: 240 },
  D: { x: 310, y: 60 },
  E: { x: 310, y: 240 },
  F: { x: 450, y: 60 },
  G: { x: 450, y: 240 },
  H: { x: 580, y: 150 },
}
const RADIUS = 22

const uid = `graph-${++sequence}`
const nodes = SAMPLE_GRAPH.nodes
const edges = SAMPLE_GRAPH.edges

const algorithm = ref<GraphAlgorithm>(props.algorithm)
const start = ref(nodes.includes(props.start) ? props.start : 'A')
const target = ref(nodes.includes(props.target) ? props.target : 'H')

const steps = computed(() => graphSteps(algorithm.value, SAMPLE_GRAPH, start.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const frontierLabel = computed(() => {
  if (algorithm.value === 'bfs') return 'Fila (sai o da frente)'
  if (algorithm.value === 'dfs') return 'Pilha de recursão (topo à direita)'
  return 'Fronteira (menor distância primeiro)'
})

const showWeights = computed(() => algorithm.value === 'dijkstra')

function position(node: string): { x: number; y: number } {
  return POSITIONS[node] ?? { x: 0, y: 0 }
}

function edgeKey(a: string, b: string): string {
  return [a, b].sort().join('-')
}

const treeEdges = computed(() => {
  const set = new Set<string>()
  const parent = current.value?.parent ?? {}
  for (const [child, from] of Object.entries(parent)) if (from !== null) set.add(edgeKey(child, from))
  return set
})

const pathEdges = computed(() => {
  const set = new Set<string>()
  if (algorithm.value !== 'dijkstra' || !current.value) return set
  const path = pathTo(current.value.parent, start.value, target.value)
  for (let i = 1; i < path.length; i++) set.add(edgeKey(path[i - 1], path[i]))
  return set
})

function isExamined(a: string, b: string): boolean {
  const edge = current.value?.edge
  return edge !== null && edge !== undefined && edgeKey(edge[0], edge[1]) === edgeKey(a, b)
}

function nodeClass(node: string): Record<string, boolean> {
  const step = current.value
  if (!step) return {}
  return {
    current: step.current === node,
    visited: step.visited.includes(node),
    frontier: step.frontier.includes(node),
  }
}

function distLabel(node: string): string {
  const value = current.value?.dist?.[node]
  if (value === undefined) return ''
  return Number.isFinite(value) ? String(value) : '∞'
}

const route = computed(() => {
  const step = current.value
  if (algorithm.value !== 'dijkstra' || !step?.dist) return null
  const cost = step.dist[target.value]
  const path = pathTo(step.parent, start.value, target.value)
  if (!Number.isFinite(cost) || path.length === 0) return { text: 'ainda não alcançado', cost: null }
  return { text: path.join(' → '), cost }
})
</script>

<template>
  <section class="viz" aria-label="Visualização de percurso em grafo">
    <div class="params">
      <label>
        Algoritmo
        <select v-model="algorithm">
          <option value="bfs">BFS (busca em largura)</option>
          <option value="dfs">DFS (busca em profundidade)</option>
          <option value="dijkstra">Dijkstra (menor caminho)</option>
        </select>
      </label>
      <label>
        Início
        <select v-model="start">
          <option v-for="node in nodes" :key="node" :value="node">{{ node }}</option>
        </select>
      </label>
      <label v-if="showWeights">
        Destino
        <select v-model="target">
          <option v-for="node in nodes" :key="node" :value="node">{{ node }}</option>
        </select>
      </label>
    </div>

    <template v-if="current">
      <svg
        class="graph"
        viewBox="0 0 640 300"
        role="img"
        aria-label="Grafo de 8 vértices, de A a H. O estado de cada vértice está descrito nas listas abaixo."
      >
        <g>
          <template v-for="edge in edges" :key="`${uid}-${edge.from}-${edge.to}`">
            <line
              :x1="position(edge.from).x"
              :y1="position(edge.from).y"
              :x2="position(edge.to).x"
              :y2="position(edge.to).y"
              class="edge"
              :class="{
                tree: treeEdges.has(edgeKey(edge.from, edge.to)),
                path: pathEdges.has(edgeKey(edge.from, edge.to)),
                examined: isExamined(edge.from, edge.to),
              }"
            />
            <g v-if="showWeights">
              <rect
                :x="(position(edge.from).x + position(edge.to).x) / 2 - 12"
                :y="(position(edge.from).y + position(edge.to).y) / 2 - 10"
                width="24"
                height="20"
                rx="4"
                class="weight-bg"
              />
              <text
                :x="(position(edge.from).x + position(edge.to).x) / 2"
                :y="(position(edge.from).y + position(edge.to).y) / 2"
                class="weight"
                text-anchor="middle"
                dominant-baseline="central"
              >
                {{ edge.weight }}
              </text>
            </g>
          </template>
        </g>

        <g v-for="node in nodes" :key="`${uid}-${node}`">
          <circle :cx="position(node).x" :cy="position(node).y" :r="RADIUS" class="node" :class="nodeClass(node)" />
          <text :x="position(node).x" :y="position(node).y" class="node-label" text-anchor="middle" dominant-baseline="central">
            {{ node }}
          </text>
          <text
            v-if="showWeights"
            :x="position(node).x"
            :y="position(node).y + RADIUS + 14"
            class="dist"
            text-anchor="middle"
          >
            {{ distLabel(node) }}
          </text>
        </g>
      </svg>

      <p class="legend muted">
        <span class="chip c-current" aria-hidden="true" /> em processamento ·
        <span class="chip c-visited" aria-hidden="true" /> já visitado ·
        <span class="chip c-frontier" aria-hidden="true" /> na {{ algorithm === 'bfs' ? 'fila' : algorithm === 'dfs' ? 'pilha' : 'fronteira' }} ·
        linha grossa = aresta da árvore de descobertas · tracejada = aresta examinada agora<template v-if="showWeights"> · números abaixo dos vértices = distância provisória</template>.
      </p>

      <p class="message" role="status" aria-live="polite">{{ current.message }}</p>

      <StepControls
        v-model:speed="speed"
        :index="index"
        :total="total"
        :playing="playing"
        :can-autoplay="canAutoplay"
        :at-end="atEnd"
        @play="play"
        @pause="pause"
        @next="next"
        @prev="prev"
        @reset="reset"
      />

      <dl class="lists">
        <div>
          <dt>{{ frontierLabel }}</dt>
          <dd>
            <template v-if="current.frontier.length > 0">
              <span v-for="node in current.frontier" :key="node" class="tag">
                {{ node }}<template v-if="showWeights && current.dist"> ({{ distLabel(node) }})</template>
              </span>
            </template>
            <span v-else class="muted">vazia</span>
          </dd>
        </div>
        <div>
          <dt>Ordem de visita</dt>
          <dd>
            <template v-if="current.visited.length > 0">
              <span v-for="(node, i) in current.visited" :key="node" class="tag done">{{ i + 1 }}. {{ node }}</span>
            </template>
            <span v-else class="muted">nenhum ainda</span>
          </dd>
        </div>
        <div v-if="route">
          <dt>Menor caminho até {{ target }}</dt>
          <dd>
            <strong>{{ route.text }}</strong>
            <span v-if="route.cost !== null"> (custo {{ route.cost }})</span>
          </dd>
        </div>
      </dl>
    </template>
  </section>
</template>

<style scoped>
.viz {
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.params {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-4);
  margin-bottom: var(--space-3);
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

select {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.graph {
  display: block;
  width: 100%;
  height: auto;
}

.edge {
  stroke: var(--border);
  stroke-width: 3;
}

.edge.tree {
  stroke: var(--accent);
  stroke-width: 5;
}

.edge.path {
  stroke: var(--ok);
  stroke-width: 7;
}

.edge.examined {
  stroke: var(--warn);
  stroke-width: 5;
  stroke-dasharray: 8 5;
}

.weight-bg {
  fill: var(--surface);
  stroke: var(--border);
}

.weight {
  fill: var(--text);
  font-size: 12px;
  font-weight: 600;
}

.node {
  fill: var(--surface);
  stroke: var(--muted);
  stroke-width: 3;
  transition: fill 0.15s, stroke 0.15s;
}

.node.frontier {
  stroke: var(--warn);
  stroke-width: 5;
}

.node.visited {
  fill: var(--ok);
  stroke: var(--ok);
}

.node.current {
  fill: var(--accent);
  stroke: var(--accent);
}

.node-label {
  fill: var(--text);
  font-size: 16px;
  font-weight: 700;
  pointer-events: none;
}

.node.visited ~ .node-label,
.node.current ~ .node-label {
  fill: var(--bg);
}

.dist {
  fill: var(--text);
  font-size: 13px;
  font-weight: 700;
}

.legend {
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
}

.chip {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.c-current {
  background: var(--accent);
}

.c-visited {
  background: var(--ok);
}

.c-frontier {
  border: 3px solid var(--warn);
}

.message {
  min-height: 3em;
  margin: var(--space-3) 0;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.lists {
  display: grid;
  gap: var(--space-3);
  margin: var(--space-4) 0 0;
}

.lists dt {
  font-size: 0.8rem;
  color: var(--muted);
}

.lists dd {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-1) 0 0;
}

.tag {
  padding: 1px var(--space-2);
  border: 1px solid var(--warn);
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.85rem;
}

.tag.done {
  border-color: var(--ok);
}
</style>
