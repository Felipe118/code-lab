<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { hashTableSteps } from '@/lib/algorithms/hashTable'

const MAX_KEYS = 24

const props = withDefaults(
  defineProps<{ keys?: string[]; capacity?: number; maxLoadFactor?: number }>(),
  {
    keys: () => ['banana', 'maçã', 'uva', 'kiwi', 'pera', 'manga'],
    capacity: 4,
    maxLoadFactor: 0.75,
  },
)

const keys = ref<string[]>([...props.keys])
const capacity = ref(props.capacity)
const autoResize = ref(Number.isFinite(props.maxLoadFactor))
const draft = ref('')

const steps = computed(() =>
  hashTableSteps(keys.value, {
    capacity: capacity.value,
    maxLoadFactor: autoResize.value ? props.maxLoadFactor : Infinity,
  }),
)
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset, goTo } = useStepper(steps)

const collisions = computed(() => steps.value.slice(0, index.value + 1).filter((step) => step.collision).length)
const longestChain = computed(() => Math.max(0, ...(current.value?.buckets.map((bucket) => bucket.length) ?? [])))

async function showOperation(opIndex: number): Promise<void> {
  await nextTick()
  const first = steps.value.findIndex((step) => step.opIndex === opIndex)
  goTo(first === -1 ? 0 : first)
}

onMounted(() => goTo(total.value - 1))

async function addKey(): Promise<void> {
  const key = draft.value.trim()
  if (!key || keys.value.length >= MAX_KEYS) return
  keys.value = [...keys.value, key]
  draft.value = ''
  await showOperation(keys.value.length - 1)
}

async function restore(): Promise<void> {
  keys.value = [...props.keys]
  capacity.value = props.capacity
  autoResize.value = Number.isFinite(props.maxLoadFactor)
  await nextTick()
  goTo(total.value - 1)
}

function clear(): void {
  keys.value = []
}

function bucketClasses(i: number): Record<string, boolean> {
  const step = current.value
  return { active: step?.bucket === i, resized: step?.resized === true }
}
</script>

<template>
  <section class="viz" aria-label="Visualização da hash table com encadeamento">
    <form class="params" @submit.prevent="addKey">
      <label>
        Nova chave
        <input v-model="draft" type="text" class="field" maxlength="16" placeholder="ex.: laranja" />
      </label>
      <button type="submit" class="btn btn-primary" :disabled="keys.length >= MAX_KEYS">Inserir</button>
      <label>
        Baldes iniciais
        <select v-model.number="capacity">
          <option :value="1">1</option>
          <option :value="2">2</option>
          <option :value="4">4</option>
          <option :value="8">8</option>
        </select>
      </label>
      <label class="check">
        <input v-model="autoResize" type="checkbox" />
        Redimensionar com fator de carga acima de {{ props.maxLoadFactor }}
      </label>
      <button type="button" class="btn" @click="clear">Limpar</button>
      <button type="button" class="btn" @click="restore">Restaurar</button>
    </form>

    <template v-if="current">
      <ol class="buckets" aria-label="Baldes da tabela">
        <li v-for="(bucket, i) in current.buckets" :key="i" class="bucket" :class="bucketClasses(i)">
          <span class="slot">{{ i }}</span>
          <span v-if="bucket.length === 0" class="empty muted">vazio</span>
          <template v-else>
            <span v-for="(key, j) in bucket" :key="key" class="chain">
              <span v-if="j > 0" class="arrow" aria-hidden="true">→</span>
              <span class="chip" :class="{ current: key === current.key && current.bucket === i }">{{ key }}</span>
            </span>
          </template>
          <span v-if="current.bucket === i" class="mark" aria-hidden="true">◀ balde escolhido</span>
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
          <dt>Chaves</dt>
          <dd>{{ current.size }}</dd>
        </div>
        <div>
          <dt>Baldes</dt>
          <dd>{{ current.capacity }}</dd>
        </div>
        <div>
          <dt>Fator de carga</dt>
          <dd>{{ current.loadFactor.toFixed(2) }}</dd>
        </div>
        <div>
          <dt>Colisões até aqui</dt>
          <dd>{{ collisions }}</dd>
        </div>
        <div>
          <dt>Maior cadeia</dt>
          <dd>{{ longestChain }}</dd>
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
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  font-size: 0.9rem;
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.field,
.params select {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.field {
  width: 9rem;
}

.buckets {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bucket {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.4rem;
  padding: var(--space-1) var(--space-2);
  background: var(--surface-2);
  border: 2px solid transparent;
  border-radius: var(--radius);
}

.bucket.active {
  border-color: var(--accent);
}

.bucket.resized {
  border-color: var(--warn);
}

.slot {
  min-width: 1.8rem;
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--muted);
}

.chain {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.chip {
  padding: 2px var(--space-2);
  font-family: var(--font-mono);
  font-size: 0.85rem;
  background: var(--accent-soft);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.chip.current {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.arrow {
  color: var(--muted);
}

.mark {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--accent);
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
