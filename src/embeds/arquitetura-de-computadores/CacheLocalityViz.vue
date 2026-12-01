<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { cacheSteps, hitRate, matrixAccesses, strideAccesses } from '@/lib/arquitetura/cache'

type Pattern = 'seq' | 'stride' | 'rows' | 'cols'

const MATRIX_N = 6
const COUNT = 16

const props = withDefaults(defineProps<{ pattern?: Pattern; lineSize?: number; lines?: number }>(), {
  pattern: 'seq',
  lineSize: 4,
  lines: 2,
})

const pattern = ref<Pattern>(props.pattern)
const lineSize = ref(props.lineSize)
const lines = ref(props.lines)
const stride = ref(4)

const accesses = computed(() => {
  switch (pattern.value) {
    case 'seq':
      return strideAccesses(COUNT, 1)
    case 'stride':
      return strideAccesses(COUNT, stride.value)
    case 'rows':
      return matrixAccesses(MATRIX_N, 'rows')
    default:
      return matrixAccesses(MATRIX_N, 'cols')
  }
})

const steps = computed(() => cacheSteps(accesses.value, { lineSize: lineSize.value, lines: lines.value }))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const memorySize = computed(() => Math.max(...accesses.value) + 1)
const memoryLines = computed(() => {
  const count = Math.ceil(memorySize.value / lineSize.value)
  return Array.from({ length: count }, (_, line) => ({
    line,
    cells: Array.from({ length: lineSize.value }, (_, k) => line * lineSize.value + k).filter((address) => address < memorySize.value),
  }))
})

const visited = computed(() => new Set(accesses.value.slice(0, index.value)))
const rate = computed(() => (current.value ? Math.round(hitRate(current.value.hits, current.value.misses) * 100) : 0))

function cellClasses(address: number): Record<string, boolean> {
  return { now: current.value?.address === address, seen: visited.value.has(address) }
}

function lineClasses(line: number): Record<string, boolean> {
  const step = current.value
  return {
    cached: step?.cache.includes(line) ?? false,
    hit: step?.line === line && step.hit === true,
    miss: step?.line === line && step.hit === false,
  }
}

const patternLabel = computed(
  () =>
    ({
      seq: 'Sequencial (1 em 1)',
      stride: `Saltos de ${stride.value} em ${stride.value}`,
      rows: `Matriz ${MATRIX_N}×${MATRIX_N} por linhas`,
      cols: `Matriz ${MATRIX_N}×${MATRIX_N} por colunas`,
    })[pattern.value],
)
</script>

<template>
  <section class="viz" aria-label="Visualização de cache e localidade">
    <div class="params">
      <label>
        Padrão de acesso
        <select v-model="pattern">
          <option value="seq">Sequencial</option>
          <option value="stride">Com saltos</option>
          <option value="rows">Matriz por linhas</option>
          <option value="cols">Matriz por colunas</option>
        </select>
      </label>
      <label v-if="pattern === 'stride'">
        Salto: <strong>{{ stride }}</strong>
        <input v-model.number="stride" type="range" min="1" max="8" />
      </label>
      <label>
        Elementos por linha
        <select v-model.number="lineSize">
          <option :value="1">1</option>
          <option :value="2">2</option>
          <option :value="4">4</option>
          <option :value="8">8</option>
        </select>
      </label>
      <label>
        Linhas no cache: <strong>{{ lines }}</strong>
        <input v-model.number="lines" type="range" min="1" max="6" />
      </label>
    </div>

    <template v-if="current">
      <p class="muted small">
        {{ patternLabel }}: {{ accesses.length }} acessos. A memória é mostrada em linhas de {{ lineSize }}
        {{ lineSize === 1 ? 'elemento' : 'elementos' }}.
      </p>

      <h4 class="title">Memória (RAM)</h4>
      <ol class="memory" aria-label="Memória dividida em linhas de cache">
        <li v-for="m in memoryLines" :key="m.line" class="mline" :class="lineClasses(m.line)">
          <span class="line-id">L{{ m.line }}</span>
          <span v-for="address in m.cells" :key="address" class="cell" :class="cellClasses(address)">{{ address }}</span>
        </li>
      </ol>

      <h4 class="title">Cache ({{ current.cache.length }} de {{ lines }} linhas, da menos para a mais recente)</h4>
      <ol class="cache" aria-label="Conteúdo do cache">
        <li v-for="slot in lines" :key="slot" class="slot" :class="{ filled: current.cache[slot - 1] !== undefined }">
          <template v-if="current.cache[slot - 1] !== undefined">L{{ current.cache[slot - 1] }}</template>
          <template v-else>vazia</template>
        </li>
      </ol>

      <p class="message" role="status" aria-live="polite">
        <span v-if="current.hit !== null" class="badge" :class="current.hit ? 'ok' : 'err'">{{ current.hit ? 'ACERTO' : 'FALHA' }}</span>
        {{ current.message }}
      </p>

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
          <dt>Acertos</dt>
          <dd>{{ current.hits }}</dd>
        </div>
        <div>
          <dt>Falhas</dt>
          <dd>{{ current.misses }}</dd>
        </div>
        <div>
          <dt>Taxa de acerto</dt>
          <dd>{{ rate }}%</dd>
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
  margin-bottom: var(--space-3);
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

.small {
  margin: 0 0 var(--space-3);
  font-size: 0.85rem;
}

.title {
  margin: var(--space-3) 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.memory {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.mline {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: var(--space-1);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: background 0.2s, border-color 0.2s;
}

.mline.cached {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.mline.hit {
  border-color: var(--ok);
}

.mline.miss {
  border-color: var(--err);
}

.line-id {
  width: 1.6rem;
  font-size: 0.65rem;
  color: var(--muted);
}

.cell {
  min-width: 1.7rem;
  padding: 2px 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--muted);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 4px;
}

.cell.seen {
  color: var(--text);
}

.cell.now {
  font-weight: 700;
  color: var(--accent-contrast);
  background: var(--accent);
  border-color: var(--accent);
}

.cache {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.slot {
  min-width: 4rem;
  padding: var(--space-2);
  text-align: center;
  font-family: var(--font-mono);
  color: var(--muted);
  border: 2px dashed var(--border);
  border-radius: var(--radius);
}

.slot.filled {
  color: var(--text);
  font-weight: 700;
  background: var(--accent-soft);
  border: 2px solid var(--accent);
}

.message {
  min-height: 3em;
  margin: var(--space-4) 0 var(--space-3);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.badge {
  display: inline-block;
  margin-right: var(--space-2);
  padding: 0 var(--space-2);
  font-size: 0.75rem;
  font-weight: 700;
  border: 2px solid currentcolor;
  border-radius: var(--radius);
}

.badge.ok {
  color: var(--ok);
}

.badge.err {
  color: var(--err);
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

@media (prefers-reduced-motion: reduce) {
  .mline {
    transition: none;
  }
}
</style>
