<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { linkedListSteps, type ListOp } from '@/lib/algorithms/linkedList'

const MAX_OPS = 30

const props = withDefaults(defineProps<{ values?: number[] }>(), { values: () => [7, 3, 9, 4] })

const initialOps = (): ListOp[] => props.values.map((value) => ({ type: 'pushBack', value }))
const ops = ref<ListOp[]>(initialOps())
const draft = ref<number | ''>(5)

const steps = computed(() => linkedListSteps(ops.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset, goTo } = useStepper(steps)

const value = computed(() => (draft.value === '' || !Number.isFinite(Number(draft.value)) ? null : Number(draft.value)))

onMounted(() => goTo(total.value - 1))

async function run(type: ListOp['type']): Promise<void> {
  if (value.value === null || ops.value.length >= MAX_OPS) return
  ops.value = [...ops.value, { type, value: value.value }]
  await nextTick()
  const first = steps.value.findIndex((step) => step.opIndex === ops.value.length - 1)
  goTo(first === -1 ? 0 : first)
}

async function restore(): Promise<void> {
  ops.value = initialOps()
  await nextTick()
  goTo(total.value - 1)
}

function clear(): void {
  ops.value = []
}

function nodeClasses(i: number): Record<string, boolean> {
  const step = current.value
  return { current: step?.current === i, found: step?.found === i }
}
</script>

<template>
  <section class="viz" aria-label="Visualização da lista ligada">
    <form class="params" @submit.prevent="run('pushBack')">
      <label>
        Valor
        <input v-model.number="draft" type="number" class="field" />
      </label>
      <button type="button" class="btn" :disabled="value === null" @click="run('pushFront')">Inserir no início</button>
      <button type="submit" class="btn btn-primary" :disabled="value === null">Inserir no fim</button>
      <button type="button" class="btn" :disabled="value === null" @click="run('find')">Buscar</button>
      <button type="button" class="btn" :disabled="value === null" @click="run('remove')">Remover</button>
      <button type="button" class="btn" @click="clear">Limpar</button>
      <button type="button" class="btn" @click="restore">Restaurar</button>
    </form>

    <template v-if="current">
      <div class="list" aria-label="Nós da lista">
        <span class="head" aria-hidden="true">head →</span>
        <template v-if="current.values.length === 0">
          <span class="null">null</span>
        </template>
        <template v-else>
          <template v-for="(item, i) in current.values" :key="`${i}-${item}`">
            <span class="node" :class="nodeClasses(i)">
              <span class="val">{{ item }}</span>
              <span class="idx">pos {{ i }}</span>
            </span>
            <span class="arrow" aria-hidden="true">→</span>
          </template>
          <span class="null">null</span>
        </template>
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
          <dt>Tamanho</dt>
          <dd>{{ current.values.length }}</dd>
        </div>
        <div>
          <dt>Nós visitados na operação</dt>
          <dd>{{ current.visited }}</dd>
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

.list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.head,
.null {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: var(--muted);
}

.arrow {
  color: var(--muted);
}

.node {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 3rem;
}

.val {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  text-align: center;
  font-family: var(--font-mono);
  font-weight: 600;
  background: var(--accent-soft);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.idx {
  font-size: 0.7rem;
  color: var(--muted);
}

.node.current .val {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.node.found .val {
  background: var(--ok);
  border-color: var(--ok);
  color: var(--bg);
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
