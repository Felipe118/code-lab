<script lang="ts">
let sequence = 0
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import {
  makeSortInput,
  SORT_ALGORITHMS,
  sortSteps,
  type InputKind,
  type SortAlgorithm,
} from '@/lib/algorithms/sorting'

const MIN_SIZE = 5
const MAX_SIZE = 30
const SHOW_VALUES_UP_TO = 16

const props = withDefaults(
  defineProps<{
    algorithm?: SortAlgorithm
    size?: number
    input?: InputKind
  }>(),
  { algorithm: 'bubble', size: 12, input: 'random' },
)

const uid = `sorting-${++sequence}`

const algorithm = ref<SortAlgorithm>(props.algorithm)
const inputKind = ref<InputKind>(props.input)
const size = ref(Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(props.size))))
const seed = ref(1)

const values = computed(() => makeSortInput(inputKind.value, size.value, seed.value))
const steps = computed(() => sortSteps(algorithm.value, values.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const label = computed(() => SORT_ALGORITHMS.find((item) => item.id === algorithm.value)?.label ?? '')
const showValues = computed(() => size.value <= SHOW_VALUES_UP_TO)

interface Bar {
  value: number
  height: number
  active: boolean
  moving: boolean
  sorted: boolean
  pivot: boolean
  dim: boolean
  marker: string
}

const bars = computed<Bar[]>(() => {
  const step = current.value
  if (!step) return []
  const max = Math.max(...step.array, 1)
  const moving = step.kind === 'swap' || step.kind === 'write'
  return step.array.map((value, i) => {
    const active = step.active.includes(i)
    const pivot = step.pivot === i
    const marker = pivot ? 'P' : active ? (moving ? '↔' : '?') : ''
    return {
      value,
      height: Math.round((value / max) * 100),
      active,
      moving: active && moving,
      sorted: step.sorted.includes(i),
      pivot,
      dim: step.range !== null && (i < step.range[0] || i > step.range[1]),
      marker,
    }
  })
})

function newRandom(): void {
  inputKind.value = 'random'
  seed.value += 1
}
</script>

<template>
  <section class="viz" aria-label="Visualização de algoritmos de ordenação">
    <div class="params">
      <label>
        Algoritmo
        <select v-model="algorithm">
          <option v-for="item in SORT_ALGORITHMS" :key="item.id" :value="item.id">{{ item.label }}</option>
        </select>
      </label>
      <label>
        Entrada
        <select v-model="inputKind">
          <option value="random">Embaralhada</option>
          <option value="sorted">Já ordenada</option>
          <option value="reversed">Invertida</option>
        </select>
      </label>
      <label>
        Tamanho: <strong>{{ size }}</strong>
        <input v-model.number="size" type="range" :min="MIN_SIZE" :max="MAX_SIZE" :aria-label="`Tamanho do array, ${size} elementos`" />
      </label>
      <button type="button" class="btn" @click="newRandom">Novo embaralhamento</button>
    </div>

    <template v-if="current">
      <ol class="bars" :aria-label="`Array durante o ${label}`" :style="{ '--count': bars.length }">
        <li
          v-for="(bar, i) in bars"
          :key="`${uid}-${i}`"
          class="bar-col"
          :class="{ dim: bar.dim }"
        >
          <span class="bar-value" :class="{ hidden: !showValues }">{{ bar.value }}</span>
          <span
            class="bar"
            :class="{ active: bar.active && !bar.moving, moving: bar.moving, sorted: bar.sorted, pivot: bar.pivot }"
            :style="{ height: `${bar.height}%` }"
          />
          <span class="marker" aria-hidden="true">{{ bar.marker }}</span>
        </li>
      </ol>

      <p class="legend muted">
        <span class="chip c-active" aria-hidden="true" /> <strong>?</strong> comparando ·
        <span class="chip c-moving" aria-hidden="true" /> <strong>↔</strong> trocando ou escrevendo ·
        <span class="chip c-sorted" aria-hidden="true" /> posição definitiva (no insertion sort, parte já ordenada) ·
        <strong>P</strong> pivô. Barras apagadas estão fora do intervalo em foco.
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
          <dt>Comparações</dt>
          <dd>{{ current.comparisons }}</dd>
        </div>
        <div>
          <dt>{{ algorithm === 'merge' ? 'Escritas' : 'Trocas' }}</dt>
          <dd>{{ current.moves }}</dd>
        </div>
        <div>
          <dt>Pares de elementos, n(n-1)/2</dt>
          <dd>{{ Math.floor((size * (size - 1)) / 2) }}</dd>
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
  gap: var(--space-3) var(--space-4);
  margin-bottom: var(--space-4);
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

.bars {
  display: flex;
  align-items: stretch;
  gap: 3px;
  height: 220px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bar-col {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  transition: opacity 0.2s;
}

.bar-col.dim {
  opacity: 0.3;
}

.bar-value {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--muted);
}

.bar-value.hidden {
  display: none;
}

.bar {
  display: block;
  width: 100%;
  min-height: 4px;
  background: var(--accent-soft);
  border: 2px solid var(--muted);
  border-radius: 4px 4px 0 0;
  transition: height 0.15s, background 0.15s;
}

.bar.active {
  background: var(--accent);
  border-color: var(--accent);
}

.bar.moving {
  background: var(--warn);
  border-color: var(--warn);
}

.bar.sorted {
  background: var(--ok);
  border-color: var(--ok);
}

.bar.pivot {
  border-style: dashed;
  border-color: var(--text);
}

.marker {
  min-height: 1.3em;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text);
}

.legend {
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
}

.chip {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.c-active {
  background: var(--accent);
}

.c-moving {
  background: var(--warn);
}

.c-sorted {
  background: var(--ok);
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
