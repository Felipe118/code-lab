<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { layoutTree, treeHeight, treeSteps, type LayoutNode, type TreeOp } from '@/lib/algorithms/tree'

const MAX_OPS = 40
const COL = 46
const ROW = 62
const PAD = 26
const RADIUS = 17

const props = withDefaults(defineProps<{ keys?: number[]; balanced?: boolean }>(), {
  keys: () => [50, 30, 70, 20, 40, 60, 80],
  balanced: false,
})

const initialOps = (): TreeOp[] => props.keys.map((key) => ({ type: 'insert', key }))
const ops = ref<TreeOp[]>(initialOps())
const balanced = ref(props.balanced)
const draft = ref<number | ''>(35)

const steps = computed(() => treeSteps(ops.value, balanced.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset, goTo } = useStepper(steps)

const value = computed(() => (draft.value === '' || !Number.isFinite(Number(draft.value)) ? null : Number(draft.value)))
const layout = computed(() => layoutTree(current.value?.root ?? null))
const width = computed(() => Math.max(1, layout.value.columns) * COL + PAD)
const height = computed(() => Math.max(1, layout.value.depth) * ROW + PAD)

const positions = computed(() => {
  const map = new Map<number, { x: number; y: number }>()
  for (const node of layout.value.nodes) map.set(node.key, { x: PAD + node.column * COL, y: PAD + node.depth * ROW - 6 })
  return map
})

const lines = computed(() =>
  layout.value.edges.flatMap((edge) => {
    const from = positions.value.get(edge.from)
    const to = positions.value.get(edge.to)
    return from && to ? [{ id: `${edge.from}-${edge.to}`, x1: from.x, y1: from.y, x2: to.x, y2: to.y }] : []
  }),
)

onMounted(() => goTo(total.value - 1))

// Ao ligar ou desligar o balanceamento, mostra o resultado final em vez de voltar ao início.
watch(balanced, async () => {
  await nextTick()
  goTo(total.value - 1)
})

async function run(type: TreeOp['type']): Promise<void> {
  if (value.value === null || ops.value.length >= MAX_OPS) return
  ops.value = [...ops.value, { type, key: value.value }]
  await nextTick()
  const first = steps.value.findIndex((step) => step.opIndex === ops.value.length - 1)
  goTo(first === -1 ? 0 : first)
}

async function restore(): Promise<void> {
  ops.value = initialOps()
  balanced.value = props.balanced
  await nextTick()
  goTo(total.value - 1)
}

function clear(): void {
  ops.value = []
}

function nodeClasses(node: LayoutNode): Record<string, boolean> {
  const step = current.value
  return {
    path: step?.path.includes(node.key) === true,
    focus: step?.focus === node.key,
    rotated: step?.rotated === node.key,
    unbalanced: balanced.value && Math.abs(node.balance) > 1,
  }
}

function position(key: number): { x: number; y: number } {
  return positions.value.get(key) ?? { x: 0, y: 0 }
}
</script>

<template>
  <section class="viz" aria-label="Visualização da árvore binária de busca">
    <form class="params" @submit.prevent="run('insert')">
      <label>
        Chave
        <input v-model.number="draft" type="number" class="field" />
      </label>
      <button type="submit" class="btn btn-primary" :disabled="value === null">Inserir</button>
      <button type="button" class="btn" :disabled="value === null" @click="run('delete')">Remover</button>
      <label class="check">
        <input v-model="balanced" type="checkbox" />
        Balancear (AVL)
      </label>
      <button type="button" class="btn" @click="clear">Limpar</button>
      <button type="button" class="btn" @click="restore">Restaurar</button>
    </form>

    <template v-if="current">
      <div class="canvas">
        <svg
          :width="width"
          :height="height"
          :viewBox="`0 0 ${width} ${height}`"
          role="img"
          :aria-label="`Árvore com ${layout.nodes.length} nós e altura ${treeHeight(current.root)}`"
        >
          <line v-for="line in lines" :key="line.id" :x1="line.x1" :y1="line.y1" :x2="line.x2" :y2="line.y2" class="edge" />
          <g v-for="node in layout.nodes" :key="node.key" :transform="`translate(${position(node.key).x} ${position(node.key).y})`">
            <circle :r="RADIUS" class="node" :class="nodeClasses(node)" />
            <text class="label" text-anchor="middle" dominant-baseline="central">{{ node.key }}</text>
            <text v-if="balanced" class="bf" text-anchor="middle" :y="RADIUS + 12">{{ node.balance > 0 ? '+' : '' }}{{ node.balance }}</text>
          </g>
        </svg>
        <p v-if="layout.nodes.length === 0" class="muted empty">Árvore vazia.</p>
      </div>

      <p class="legend muted">
        Anel grosso = nó em foco. Anel pontilhado = caminho percorrido.
        <template v-if="balanced">Número abaixo do nó = fator de balanceamento (altura esquerda menos direita). Anel tracejado em laranja = rotação.</template>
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

      <dl class="stats">
        <div>
          <dt>Nós</dt>
          <dd>{{ layout.nodes.length }}</dd>
        </div>
        <div>
          <dt>Altura</dt>
          <dd>{{ treeHeight(current.root) }}</dd>
        </div>
        <div>
          <dt>Altura ideal (log₂)</dt>
          <dd>{{ layout.nodes.length === 0 ? 0 : Math.floor(Math.log2(layout.nodes.length)) + 1 }}</dd>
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
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  font-size: 0.9rem;
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.field {
  width: 5.5rem;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.canvas {
  overflow-x: auto;
  padding: var(--space-2);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.empty {
  margin: 0;
}

.edge {
  stroke: var(--muted);
  stroke-width: 1.5;
}

.node {
  fill: var(--accent-soft);
  stroke: var(--border);
  stroke-width: 2;
}

.node.path {
  stroke: var(--accent);
  stroke-dasharray: 3 3;
}

.node.focus {
  fill: var(--accent);
  stroke: var(--accent);
  stroke-dasharray: none;
  stroke-width: 4;
}

.node.rotated {
  stroke: var(--warn);
  stroke-dasharray: 5 3;
  stroke-width: 4;
}

.node.unbalanced {
  stroke: var(--err);
  stroke-width: 4;
}

.label {
  fill: var(--text);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  pointer-events: none;
}

.node.focus + .label {
  fill: var(--accent-contrast);
}

.bf {
  fill: var(--muted);
  font-family: var(--font-mono);
  font-size: 11px;
}

.legend {
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
}

.message {
  min-height: 3em;
  margin: var(--space-3) 0;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);
  margin: var(--space-4) 0 0;
}

.stats dt {
  font-size: 0.8rem;
  color: var(--muted);
}

.stats dd {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
}
</style>
