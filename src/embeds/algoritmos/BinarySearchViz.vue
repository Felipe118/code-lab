<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { binarySearchSteps, linearSearchComparisons } from '@/lib/algorithms/search'

const MIN_SIZE = 4
const MAX_SIZE = 32

const props = withDefaults(defineProps<{ size?: number; target?: number }>(), { size: 16 })

const size = ref(Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(props.size))))
// Valores determinísticos e ordenados: 2, 5, 8, 11, ... (de 3 em 3), assim há "buracos" para buscar o que não existe.
const values = computed(() => Array.from({ length: size.value }, (_, i) => 3 * i + 2))
const targetInput = ref<number | ''>(props.target ?? 3 * Math.floor(size.value * 0.7) + 2)
const target = computed(() => {
  const parsed = Number(targetInput.value)
  return Number.isFinite(parsed) ? parsed : 0
})

const steps = computed(() => binarySearchSteps(values.value, target.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const linearCost = computed(() => linearSearchComparisons(values.value, target.value))

function cellClasses(i: number): Record<string, boolean> {
  const step = current.value
  if (!step) return {}
  return {
    out: i < step.low || i > step.high,
    mid: step.mid === i && step.found === null,
    found: step.found === i,
  }
}

function markers(i: number): string {
  const step = current.value
  if (!step || step.low > step.high) return ''
  const labels: string[] = []
  if (step.low === i) labels.push('L')
  if (step.mid === i) labels.push('M')
  if (step.high === i) labels.push('H')
  return labels.join(' ')
}
</script>

<template>
  <section class="viz" aria-label="Visualização da busca binária">
    <div class="params">
      <label>
        Tamanho do array: <strong>{{ size }}</strong>
        <input v-model.number="size" type="range" :min="MIN_SIZE" :max="MAX_SIZE" />
      </label>
      <label>
        Alvo
        <input v-model.number="targetInput" type="number" class="target" />
      </label>
      <p class="hint muted">Os valores são 2, 5, 8, 11… Tente um valor que não existe (como 4) para ver a busca falhar.</p>
    </div>

    <template v-if="current">
      <ol class="cells" aria-label="Array ordenado">
        <li v-for="(value, i) in values" :key="i" class="cell" :class="cellClasses(i)">
          <span class="value">{{ value }}</span>
          <span class="idx">{{ i }}</span>
          <span class="marker" aria-hidden="true">{{ markers(i) }}</span>
        </li>
      </ol>

      <p class="legend muted">
        <strong>L</strong> = low, <strong>M</strong> = mid, <strong>H</strong> = high. Células apagadas já foram
        descartadas.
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
          <dt>Comparações (binária)</dt>
          <dd>{{ current.comparisons }}</dd>
        </div>
        <div>
          <dt>Busca linear faria</dt>
          <dd>{{ linearCost }}</dd>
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
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

.target {
  width: 5.5rem;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.hint {
  flex-basis: 100%;
  margin: 0;
  font-size: 0.85rem;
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
  transition: opacity 0.2s;
}

.value {
  width: 100%;
  padding: var(--space-2) 0;
  text-align: center;
  font-family: var(--font-mono);
  font-weight: 600;
  background: var(--accent-soft);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: background 0.2s, border-color 0.2s;
}

.idx {
  font-size: 0.7rem;
  color: var(--muted);
}

.marker {
  min-height: 1.2em;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--accent);
  white-space: nowrap;
}

.cell.out {
  opacity: 0.3;
}

.cell.mid .value {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.cell.found .value {
  background: var(--ok);
  border-color: var(--ok);
  color: var(--bg);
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
