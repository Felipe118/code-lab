<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { DEFAULT_PC_CONFIG, producerConsumerSteps, type PcConfig, type WorkerView } from '@/lib/concorrencia/producerConsumer'

const props = withDefaults(defineProps<Partial<PcConfig>>(), {
  capacity: DEFAULT_PC_CONFIG.capacity,
  producers: DEFAULT_PC_CONFIG.producers,
  consumers: DEFAULT_PC_CONFIG.consumers,
  produceTime: DEFAULT_PC_CONFIG.produceTime,
  consumeTime: DEFAULT_PC_CONFIG.consumeTime,
  ticks: DEFAULT_PC_CONFIG.ticks,
})

const capacity = ref(props.capacity)
const producers = ref(props.producers)
const consumers = ref(props.consumers)
const produceTime = ref(props.produceTime)
const consumeTime = ref(props.consumeTime)

const config = computed<PcConfig>(() => ({
  capacity: capacity.value,
  producers: producers.value,
  consumers: consumers.value,
  produceTime: produceTime.value,
  consumeTime: consumeTime.value,
  ticks: props.ticks,
}))

const steps = computed(() => producerConsumerSteps(config.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const slots = computed(() => {
  const step = current.value
  if (!step) return []
  return Array.from({ length: step.capacity }, (_, i) => step.buffer[i] ?? null)
})

const producerViews = computed(() => (current.value?.workers ?? []).filter((w) => w.role === 'producer'))
const consumerViews = computed(() => (current.value?.workers ?? []).filter((w) => w.role === 'consumer'))

function workerText(w: WorkerView): string {
  if (w.phase === 'working') return `trabalhando (${w.remaining})`
  return w.reason === 'full' ? 'bloqueado: buffer cheio' : 'bloqueado: buffer vazio'
}
</script>

<template>
  <section class="viz" aria-label="Visualização de produtor-consumidor com buffer limitado">
    <div class="params">
      <label>Capacidade <input v-model.number="capacity" type="number" min="1" max="8" class="num" /></label>
      <label>Produtores <input v-model.number="producers" type="number" min="1" max="3" class="num" /></label>
      <label>Consumidores <input v-model.number="consumers" type="number" min="1" max="3" class="num" /></label>
      <label>Ticks por item produzido <input v-model.number="produceTime" type="number" min="1" max="6" class="num" /></label>
      <label>Ticks por item consumido <input v-model.number="consumeTime" type="number" min="1" max="6" class="num" /></label>
    </div>

    <template v-if="current">
      <div class="layout">
        <div>
          <h4 class="title">Produtores</h4>
          <ul class="workers">
            <li v-for="w in producerViews" :key="w.id" :class="w.phase">
              <strong>{{ w.id }}</strong> {{ workerText(w) }}
            </li>
          </ul>
        </div>

        <div>
          <h4 class="title">Buffer ({{ current.buffer.length }} de {{ current.capacity }})</h4>
          <ol class="buffer" aria-label="Posições do buffer">
            <li v-for="(item, i) in slots" :key="i" :class="{ filled: item !== null }">
              {{ item === null ? 'vazio' : `item ${item}` }}
            </li>
          </ol>
        </div>

        <div>
          <h4 class="title">Consumidores</h4>
          <ul class="workers">
            <li v-for="w in consumerViews" :key="w.id" :class="w.phase">
              <strong>{{ w.id }}</strong> {{ workerText(w) }}
            </li>
          </ul>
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

      <dl class="stats">
        <div>
          <dt>Tick</dt>
          <dd>{{ current.tick }}</dd>
        </div>
        <div>
          <dt>Produzidos</dt>
          <dd>{{ current.produced }}</dd>
        </div>
        <div>
          <dt>Consumidos</dt>
          <dd>{{ current.consumed }}</dd>
        </div>
        <div>
          <dt>Ticks de produtor bloqueado</dt>
          <dd>{{ current.producerBlockedTicks }}</dd>
        </div>
        <div>
          <dt>Ticks de consumidor bloqueado</dt>
          <dd>{{ current.consumerBlockedTicks }}</dd>
        </div>
      </dl>
      <p class="muted small">
        Dica: produza mais rápido do que se consome e o produtor passa a esperar (contrapressão); faça o contrário e o consumidor espera.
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

.num {
  width: 4rem;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-4);
}

.title {
  margin: 0 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.workers,
.buffer {
  margin: 0;
  padding: 0;
  list-style: none;
}

.workers li,
.buffer li {
  padding: var(--space-1) var(--space-2);
  margin-bottom: var(--space-1);
  font-size: 0.85rem;
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.workers li.blocked {
  color: var(--warn);
  border-color: var(--warn);
}

.workers li.working {
  border-color: var(--ok);
}

.buffer li {
  color: var(--muted);
  border-style: dashed;
}

.buffer li.filled {
  color: var(--accent-contrast);
  font-weight: 700;
  background: var(--accent);
  border-style: solid;
  border-color: var(--accent);
}

.message {
  min-height: 3em;
  margin: var(--space-4) 0 var(--space-3);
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

.small {
  margin: var(--space-3) 0 0;
  font-size: 0.8rem;
}
</style>
