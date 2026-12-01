<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { heapSteps, leftOf, parentOf, rightOf, type HeapOp } from '@/lib/algorithms/heap'

const MAX_OPS = 40
const MAX_SIZE = 15
const WIDTH = 600
const ROW = 58
const PAD = 24
const RADIUS = 17

const props = withDefaults(defineProps<{ values?: number[] }>(), { values: () => [9, 4, 7, 1, 8, 2] })

const initialOps = (): HeapOp[] => props.values.map((value) => ({ type: 'insert', value }))
const ops = ref<HeapOp[]>(initialOps())
const draft = ref<number | ''>(3)

const steps = computed(() => heapSteps(ops.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset, goTo } = useStepper(steps)

const value = computed(() => (draft.value === '' || !Number.isFinite(Number(draft.value)) ? null : Number(draft.value)))
const size = computed(() => current.value?.values.length ?? 0)
const levels = computed(() => (size.value === 0 ? 1 : Math.floor(Math.log2(size.value)) + 1))
const height = computed(() => levels.value * ROW + PAD)

interface Point {
  index: number
  value: number
  x: number
  y: number
}

const points = computed<Point[]>(() =>
  (current.value?.values ?? []).map((item, i) => {
    const depth = Math.floor(Math.log2(i + 1))
    const offset = i + 1 - 2 ** depth
    return { index: i, value: item, x: ((offset + 0.5) / 2 ** depth) * WIDTH, y: PAD + depth * ROW - 6 }
  }),
)

const lines = computed(() =>
  points.value.flatMap((point) => {
    if (point.index === 0) return []
    const parent = points.value[parentOf(point.index)]
    return parent ? [{ id: point.index, x1: parent.x, y1: parent.y, x2: point.x, y2: point.y }] : []
  }),
)

onMounted(() => goTo(total.value - 1))

async function run(op: HeapOp): Promise<void> {
  if (ops.value.length >= MAX_OPS) return
  ops.value = [...ops.value, op]
  await nextTick()
  const first = steps.value.findIndex((step) => step.opIndex === ops.value.length - 1)
  goTo(first === -1 ? 0 : first)
}

function insert(): Promise<void> {
  if (value.value === null || size.value >= MAX_SIZE) return Promise.resolve()
  return run({ type: 'insert', value: value.value })
}

async function restore(): Promise<void> {
  ops.value = initialOps()
  await nextTick()
  goTo(total.value - 1)
}

function clear(): void {
  ops.value = []
}

function isActive(i: number): boolean {
  return current.value?.active.includes(i) === true
}

function childrenOf(i: number): string {
  const kids = [leftOf(i), rightOf(i)].filter((k) => k < size.value)
  return kids.length === 0 ? 'folha' : `filhos ${kids.join(' e ')}`
}
</script>

<template>
  <section class="viz" aria-label="Visualização do min-heap">
    <form class="params" @submit.prevent="insert">
      <label>
        Valor
        <input v-model.number="draft" type="number" class="field" />
      </label>
      <button type="submit" class="btn btn-primary" :disabled="value === null || size >= MAX_SIZE">Inserir</button>
      <button type="button" class="btn" :disabled="size === 0" @click="run({ type: 'extract' })">Extrair o mínimo</button>
      <button type="button" class="btn" @click="clear">Limpar</button>
      <button type="button" class="btn" @click="restore">Restaurar</button>
      <span class="muted limit">Até {{ MAX_SIZE }} elementos.</span>
    </form>

    <template v-if="current">
      <div class="canvas">
        <svg :width="WIDTH" :height="height" :viewBox="`0 0 ${WIDTH} ${height}`" role="img" aria-label="Heap desenhado como árvore binária">
          <line v-for="line in lines" :key="line.id" :x1="line.x1" :y1="line.y1" :x2="line.x2" :y2="line.y2" class="edge" />
          <g v-for="point in points" :key="point.index" :transform="`translate(${point.x} ${point.y})`">
            <circle :r="RADIUS" class="node" :class="{ active: isActive(point.index), swapped: isActive(point.index) && current.swapped, root: point.index === 0 }" />
            <text class="label" text-anchor="middle" dominant-baseline="central">{{ point.value }}</text>
          </g>
        </svg>
        <p v-if="size === 0" class="muted empty">Heap vazio.</p>
      </div>

      <p class="legend muted">O mesmo heap guardado em um array (sem ponteiros). Para o índice i: pai em (i − 1) ÷ 2, filhos em 2i + 1 e 2i + 2.</p>
      <ol class="cells" aria-label="Array que guarda o heap">
        <li v-for="point in points" :key="point.index" class="cell" :class="{ active: isActive(point.index) }" :title="childrenOf(point.index)">
          <span class="val">{{ point.value }}</span>
          <span class="idx">{{ point.index }}</span>
        </li>
      </ol>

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
          <dt>Elementos</dt>
          <dd>{{ size }}</dd>
        </div>
        <div>
          <dt>Mínimo (raiz)</dt>
          <dd>{{ current.values[0] ?? '—' }}</dd>
        </div>
        <div>
          <dt>Comparações até aqui</dt>
          <dd>{{ current.comparisons }}</dd>
        </div>
        <div v-if="current.removed !== null">
          <dt>Valor extraído</dt>
          <dd>{{ current.removed }}</dd>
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

.limit {
  font-size: 0.8rem;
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

.node.root {
  stroke: var(--ok);
}

.node.active {
  fill: var(--accent);
  stroke: var(--accent);
  stroke-width: 4;
}

.node.swapped {
  stroke: var(--warn);
  stroke-dasharray: 5 3;
}

.label {
  fill: var(--text);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  pointer-events: none;
}

.node.active + .label {
  fill: var(--accent-contrast);
}

.legend {
  margin: var(--space-3) 0 var(--space-2);
  font-size: 0.8rem;
}

.cells {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 40px;
}

.val {
  width: 100%;
  padding: var(--space-2) 0;
  text-align: center;
  font-family: var(--font-mono);
  font-weight: 600;
  background: var(--accent-soft);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.cell.active .val {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.idx {
  font-size: 0.7rem;
  color: var(--muted);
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
