<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { SCENARIOS, eventLoopSteps, getScenario, isScenarioId, type ScenarioId } from '@/lib/concorrencia/eventLoop'

type Region = 'stack' | 'micro' | 'tasks' | 'webapis'

const props = withDefaults(defineProps<{ scenario?: ScenarioId; selectable?: boolean }>(), {
  scenario: 'basico',
  selectable: true,
})

const scenarioId = ref<ScenarioId>(props.scenario)
const scenario = computed(() => getScenario(scenarioId.value))
const steps = computed(() => eventLoopSteps(scenario.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const codeLines = computed(() => scenario.value.source.split('\n'))

function onScenario(event: Event): void {
  const target = event.target
  if (target instanceof HTMLSelectElement && isScenarioId(target.value)) scenarioId.value = target.value
}

/** Região que mudou neste passo, para destacar. */
const activeRegions = computed<Region[]>(() => {
  const event = current.value?.event
  if (!event) return []
  switch (event.kind) {
    case 'push':
    case 'pop':
    case 'log':
      return ['stack']
    case 'schedule-timer':
      return ['webapis']
    case 'enqueue-microtask':
      return ['micro']
    case 'timer-expired':
      return ['webapis', 'tasks']
    case 'advance-clock':
      return ['webapis']
    case 'work':
      return ['stack']
    default:
      return []
  }
})

function active(region: Region): boolean {
  return activeRegions.value.includes(region)
}

/** Topo da pilha primeiro. */
const stackTopFirst = computed(() => [...(current.value?.stack ?? [])].reverse())
</script>

<template>
  <section class="viz" aria-label="Visualização do event loop">
    <div v-if="selectable" class="params">
      <label>
        Cenário
        <select :value="scenarioId" @change="onScenario">
          <option v-for="s in SCENARIOS" :key="s.id" :value="s.id">{{ s.title }}</option>
        </select>
      </label>
    </div>

    <template v-if="current">
      <div class="layout">
        <div>
          <h4 class="title">Código</h4>
          <ol class="code" aria-label="Código do cenário">
            <li v-for="(text, i) in codeLines" :key="i" :class="{ here: current.line === i + 1 }" :aria-current="current.line === i + 1 ? 'step' : undefined">
              <span class="ln">{{ i + 1 }}</span>
              <code>{{ text }}</code>
            </li>
          </ol>
          <h4 class="title">Saída (console)</h4>
          <ol class="output" aria-label="Saída do console">
            <li v-if="current.output.length === 0" class="muted">vazia</li>
            <li v-for="(line, i) in current.output" :key="i">{{ line }}</li>
          </ol>
        </div>

        <div class="regions">
          <section class="box" :class="{ active: active('stack') }" aria-label="Pilha de chamadas">
            <h4 class="title">Pilha de chamadas</h4>
            <ul class="items">
              <li v-if="stackTopFirst.length === 0" class="empty">vazia</li>
              <li v-for="(frame, i) in stackTopFirst" :key="`${frame}-${i}`" class="item">{{ frame }}</li>
            </ul>
          </section>

          <section class="box" :class="{ active: active('webapis') }" aria-label="Web APIs e timers">
            <h4 class="title">Web APIs (timers)</h4>
            <ul class="items">
              <li v-if="current.webApis.length === 0" class="empty">nenhum</li>
              <li v-for="t in current.webApis" :key="t.label" class="item">
                {{ t.label }} <span class="muted">· faltam {{ t.remaining }} ms</span>
              </li>
            </ul>
          </section>

          <section class="box micro" :class="{ active: active('micro') }" aria-label="Fila de microtarefas">
            <h4 class="title">Fila de microtarefas</h4>
            <ol class="items queue">
              <li v-if="current.microtasks.length === 0" class="empty">vazia</li>
              <li v-for="(label, i) in current.microtasks" :key="`${label}-${i}`" class="item">{{ label }}</li>
            </ol>
          </section>

          <section class="box" :class="{ active: active('tasks') }" aria-label="Fila de tarefas">
            <h4 class="title">Fila de tarefas (macrotarefas)</h4>
            <ol class="items queue">
              <li v-if="current.tasks.length === 0" class="empty">vazia</li>
              <li v-for="(label, i) in current.tasks" :key="`${label}-${i}`" class="item">{{ label }}</li>
            </ol>
          </section>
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
          <dt>Relógio virtual</dt>
          <dd>{{ current.time }} ms</dd>
        </div>
        <div>
          <dt>Microtarefas na fila</dt>
          <dd>{{ current.microtasks.length }}</dd>
        </div>
        <div>
          <dt>Tarefas na fila</dt>
          <dd>{{ current.tasks.length }}</dd>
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
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: var(--space-4);
}

.title {
  margin: 0 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.code,
.output,
.items {
  margin: 0 0 var(--space-3);
  padding: 0;
  list-style: none;
}

.code li {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border: 2px solid transparent;
  border-radius: var(--radius);
  font-size: 0.82rem;
}

.code li.here {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.ln {
  width: 1.2rem;
  color: var(--muted);
  font-size: 0.75rem;
}

.output li {
  font-family: var(--font-mono);
  font-size: 0.85rem;
}

.regions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--space-3);
  align-content: start;
}

.box {
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: border-color 0.2s;
}

.box.active {
  border-color: var(--accent);
}

.box .items {
  margin: 0;
}

.item {
  padding: var(--space-1) var(--space-2);
  margin-bottom: var(--space-1);
  font-size: 0.8rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.queue {
  list-style: decimal inside;
}

.queue .item {
  list-style: none;
}

.empty {
  padding: var(--space-1) 0;
  font-size: 0.8rem;
  color: var(--muted);
  list-style: none;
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

@media (prefers-reduced-motion: reduce) {
  .box {
    transition: none;
  }
}
</style>
