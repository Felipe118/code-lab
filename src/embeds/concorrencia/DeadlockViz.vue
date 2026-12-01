<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import {
  DEADLOCK_PRESETS,
  LOCKS,
  PROGRAM_LENGTH,
  THREADS,
  applyGlobalOrder,
  deadlockSteps,
  type DeadlockConfig,
  type LockId,
  type LockOrder,
  type ThreadId,
} from '@/lib/concorrencia/deadlock'

type OrderKey = 'L1L2' | 'L2L1'

const ORDERS: Record<OrderKey, LockOrder> = { L1L2: ['L1', 'L2'], L2L1: ['L2', 'L1'] }
const ORDER_LABEL: Record<OrderKey, string> = { L1L2: 'L1 e depois L2', L2L1: 'L2 e depois L1' }

const props = withDefaults(defineProps<{ ordered?: boolean; orderA?: OrderKey; orderB?: OrderKey }>(), {
  ordered: false,
  orderA: 'L1L2',
  orderB: 'L2L1',
})

const orderA = ref<OrderKey>(props.orderA)
const orderB = ref<OrderKey>(props.orderB)
const ordered = ref(props.ordered)
const schedule = ref(DEADLOCK_PRESETS[0]?.schedule ?? 'ABABABABAB')

const configured = computed<DeadlockConfig>(() => ({ A: ORDERS[orderA.value], B: ORDERS[orderB.value] }))
const effective = computed<DeadlockConfig>(() => (ordered.value ? applyGlobalOrder() : configured.value))
const steps = computed(() => deadlockSteps(configured.value, schedule.value, ordered.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const edgePaths: Record<ThreadId, { d: string; lx: number; ly: number }> = {
  A: { d: 'M 105 62 Q 170 18 235 62', lx: 170, ly: 24 },
  B: { d: 'M 235 98 Q 170 142 105 98', lx: 170, ly: 148 },
}
const nodeX: Record<ThreadId, number> = { A: 80, B: 260 }

function inCycle(edgeFrom: ThreadId, edgeTo: ThreadId): boolean {
  const cycle = current.value?.cycle
  if (!cycle) return false
  return cycle.includes(edgeFrom) && cycle.includes(edgeTo)
}

const statusText = computed(() => {
  switch (current.value?.status) {
    case 'deadlock':
      return 'Deadlock'
    case 'done':
      return 'Concluído sem travar'
    default:
      return 'Em execução'
  }
})

const graphLabel = computed(() => {
  const edges = current.value?.edges ?? []
  if (edges.length === 0) return 'Grafo de espera sem arestas: ninguém espera ninguém.'
  const list = edges.map((e) => `${e.from} espera ${e.to} por ${e.lock}`).join('; ')
  return `Grafo de espera: ${list}.${current.value?.cycle ? ' Há um ciclo.' : ''}`
})

function onPreset(event: Event): void {
  const target = event.target
  if (target instanceof HTMLSelectElement) schedule.value = target.value
}

function holderOf(lock: LockId): string {
  return current.value?.holders[lock] ?? 'livre'
}

function threadStatus(t: ThreadId): string {
  const waiting = current.value?.waitingFor[t]
  if (waiting) return `espera ${waiting}`
  return (current.value?.progress[t] ?? 0) >= PROGRAM_LENGTH ? 'concluída' : 'pronta'
}
</script>

<template>
  <section class="viz" aria-label="Visualização de deadlock com dois locks">
    <div class="params">
      <label>
        Thread A pega
        <select v-model="orderA" :disabled="ordered">
          <option v-for="(label, key) in ORDER_LABEL" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>
        Thread B pega
        <select v-model="orderB" :disabled="ordered">
          <option v-for="(label, key) in ORDER_LABEL" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>
        Intercalação
        <select :value="schedule" @change="onPreset">
          <option v-for="p in DEADLOCK_PRESETS" :key="p.schedule" :value="p.schedule">{{ p.label }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="ordered" type="checkbox" />
        Corrigir: todos pegam L1 antes de L2
      </label>
    </div>

    <template v-if="current">
      <div class="layout">
        <div>
          <h4 class="title">Ordem de aquisição usada</h4>
          <ul class="plain">
            <li v-for="t in THREADS" :key="t">
              <strong>{{ t }}</strong
              >: {{ effective[t][0] }}, depois {{ effective[t][1] }}
              <span class="muted">({{ threadStatus(t) }}, passo {{ current.progress[t] }}/{{ PROGRAM_LENGTH }})</span>
            </li>
          </ul>
          <h4 class="title">Locks</h4>
          <ul class="locks">
            <li v-for="l in LOCKS" :key="l" :class="{ taken: current.holders[l] !== null }">
              <strong>{{ l }}</strong
              >: {{ current.holders[l] === null ? 'livre' : `com ${holderOf(l)}` }}
            </li>
          </ul>
        </div>

        <div>
          <h4 class="title">Grafo de espera</h4>
          <svg class="graph" viewBox="0 0 340 170" role="img" :aria-label="graphLabel">
            <defs>
              <marker id="dl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" class="arrow" />
              </marker>
              <marker id="dl-arrow-cycle" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" class="arrow cycle" />
              </marker>
            </defs>
            <g v-for="e in current.edges" :key="`${e.from}-${e.to}`">
              <path
                :d="edgePaths[e.from].d"
                class="edge"
                :class="{ cycle: inCycle(e.from, e.to) }"
                :marker-end="inCycle(e.from, e.to) ? 'url(#dl-arrow-cycle)' : 'url(#dl-arrow)'"
              />
              <text :x="edgePaths[e.from].lx" :y="edgePaths[e.from].ly" class="edge-label" text-anchor="middle">espera {{ e.lock }}</text>
            </g>
            <g v-for="t in THREADS" :key="t">
              <circle :cx="nodeX[t]" cy="80" r="26" class="node" :class="{ cycle: current.cycle?.includes(t) }" />
              <text :x="nodeX[t]" y="86" text-anchor="middle" class="node-label">{{ t }}</text>
            </g>
          </svg>
          <p class="status" :class="current.status">{{ statusText }}</p>
        </div>
      </div>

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

      <p v-if="current.cycle" class="muted small">
        Condições de Coffman presentes: exclusão mútua, posse e espera, sem preempção e espera circular. Quebrar uma delas (aqui, a espera circular, com ordem global) evita o deadlock.
      </p>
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
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

.params select {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: var(--space-4);
}

.title {
  margin: 0 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.plain,
.locks {
  margin: 0 0 var(--space-3);
  padding: 0;
  list-style: none;
}

.plain li,
.locks li {
  padding: var(--space-1) var(--space-2);
  margin-bottom: var(--space-1);
}

.locks li {
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.locks li.taken {
  border-color: var(--warn);
}

.graph {
  width: 100%;
  max-width: 24rem;
  height: auto;
}

.node {
  fill: var(--surface-2);
  stroke: var(--border);
  stroke-width: 2;
}

.node.cycle {
  stroke: var(--err);
}

.node-label {
  fill: var(--text);
  font-weight: 700;
  font-size: 18px;
}

.edge {
  fill: none;
  stroke: var(--muted);
  stroke-width: 2.5;
}

.edge.cycle {
  stroke: var(--err);
}

.arrow {
  fill: var(--muted);
}

.arrow.cycle {
  fill: var(--err);
}

.edge-label {
  fill: var(--text);
  font-size: 12px;
}

.status {
  margin: 0;
  font-weight: 700;
}

.status.deadlock {
  color: var(--err);
}

.status.done {
  color: var(--ok);
}

.message {
  min-height: 3em;
  margin: var(--space-4) 0 var(--space-3);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.small {
  margin: var(--space-3) 0 0;
  font-size: 0.8rem;
}
</style>
