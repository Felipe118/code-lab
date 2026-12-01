<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import {
  OP_LABEL,
  RACE_PRESETS,
  programFor,
  raceSteps,
  sanitizeSchedule,
  type RaceMode,
  type ThreadId,
} from '@/lib/concorrencia/race'

const THREADS: readonly ThreadId[] = ['A', 'B']
const MODES: { id: RaceMode; label: string }[] = [
  { id: 'none', label: 'Sem proteção' },
  { id: 'lock', label: 'Com lock' },
  { id: 'atomic', label: 'Operação atômica' },
]

const props = withDefaults(defineProps<{ mode?: RaceMode; schedule?: string }>(), {
  mode: 'none',
  schedule: 'ABABAB',
})

const mode = ref<RaceMode>(props.mode)
const schedule = ref(sanitizeSchedule(props.schedule))

const steps = computed(() => raceSteps(schedule.value, mode.value))
const program = computed(() => programFor(mode.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const presetValue = computed(() => RACE_PRESETS.find((p) => p.schedule === schedule.value)?.schedule ?? '')

function onSchedule(event: Event): void {
  const target = event.target
  if (target instanceof HTMLInputElement) schedule.value = sanitizeSchedule(target.value)
}

function onPreset(event: Event): void {
  const target = event.target
  if (target instanceof HTMLSelectElement && target.value !== '') schedule.value = target.value
}

function opState(thread: ThreadId, i: number): 'done' | 'next' | 'todo' {
  const progress = current.value?.progress[thread] ?? 0
  if (i < progress) return 'done'
  return i === progress ? 'next' : 'todo'
}

function isLastActor(thread: ThreadId): boolean {
  const event = current.value?.event
  return event !== undefined && (event.kind === 'exec' || event.kind === 'blocked') && event.thread === thread
}
</script>

<template>
  <section class="viz" aria-label="Visualização de race condition em um contador compartilhado">
    <div class="params">
      <label>
        Proteção
        <select v-model="mode">
          <option v-for="m in MODES" :key="m.id" :value="m.id">{{ m.label }}</option>
        </select>
      </label>
      <label>
        Intercalação
        <select :value="presetValue" @change="onPreset">
          <option value="">Personalizada</option>
          <option v-for="p in RACE_PRESETS" :key="p.schedule" :value="p.schedule">{{ p.label }}</option>
        </select>
      </label>
      <label>
        Ordem (A/B)
        <input :value="schedule" class="text" type="text" inputmode="text" maxlength="20" spellcheck="false" aria-describedby="race-help" @input="onSchedule" />
      </label>
    </div>
    <p id="race-help" class="muted small">
      Cada letra é a thread que executa o próximo passo. Letras de thread bloqueada ou concluída são ignoradas; o que sobrar roda em seguida (A, depois B).
    </p>

    <template v-if="current">
      <div class="layout">
        <div v-for="t in THREADS" :key="t" class="thread" :class="{ active: isLastActor(t) }">
          <h4 class="title">
            Thread {{ t }}
            <span v-if="current.waiting.includes(t)" class="badge warn">bloqueada</span>
            <span v-else-if="current.progress[t] >= program.length" class="badge ok">concluída</span>
          </h4>
          <ol class="ops" :aria-label="`Passos da thread ${t}`">
            <li v-for="(op, i) in program" :key="i" :class="opState(t, i)" :aria-current="opState(t, i) === 'next' ? 'step' : undefined">
              {{ OP_LABEL[op] }}
            </li>
          </ol>
          <div class="reg">
            <span class="k">Registrador</span>
            <span class="v">{{ current.registers[t] ?? '-' }}</span>
          </div>
        </div>

        <div class="memory">
          <h4 class="title">Memória compartilhada</h4>
          <div class="counter" :class="{ bad: current.lostUpdates > 0 }">
            <span class="k">contador</span>
            <span class="v big">{{ current.counter }}</span>
          </div>
          <div v-if="mode === 'lock'" class="reg">
            <span class="k">Dono do lock</span>
            <span class="v">{{ current.holder ?? 'livre' }}</span>
          </div>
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
          <dt>Incrementos concluídos</dt>
          <dd>{{ current.completedIncrements }}</dd>
        </div>
        <div>
          <dt>Valor do contador</dt>
          <dd>{{ current.counter }}</dd>
        </div>
        <div :class="{ bad: current.lostUpdates > 0 }">
          <dt>Atualizações perdidas</dt>
          <dd>{{ current.lostUpdates }}</dd>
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
  margin-bottom: var(--space-2);
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

.params select,
.text {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.text {
  width: 9rem;
  font-family: var(--font-mono);
}

.small {
  margin: 0 0 var(--space-4);
  font-size: 0.8rem;
}

.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: var(--space-4);
}

.thread,
.memory {
  padding: var(--space-3);
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: border-color 0.2s;
}

.thread.active {
  border-color: var(--accent);
}

.title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-2);
  font-size: 0.9rem;
}

.badge {
  padding: 0 var(--space-2);
  font-size: 0.7rem;
  font-weight: 700;
  border: 1px solid currentColor;
  border-radius: var(--radius);
}

.badge.warn {
  color: var(--warn);
}

.badge.ok {
  color: var(--ok);
}

.ops {
  margin: 0 0 var(--space-3);
  padding: 0;
  list-style: none;
}

.ops li {
  padding: var(--space-1) var(--space-2);
  margin-bottom: var(--space-1);
  font-size: 0.85rem;
  border: 2px solid transparent;
  border-radius: var(--radius);
}

.ops li.done {
  color: var(--muted);
  text-decoration: line-through;
}

.ops li.next {
  font-weight: 700;
  background: var(--accent-soft);
  border-color: var(--accent);
}

.reg,
.counter {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.counter {
  margin-bottom: var(--space-2);
  border-width: 2px;
}

.counter.bad,
.stats .bad dd {
  color: var(--err);
  border-color: var(--err);
}

.k {
  font-size: 0.75rem;
  color: var(--muted);
}

.v {
  font-family: var(--font-mono);
  font-weight: 700;
}

.v.big {
  font-size: 1.6rem;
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
  .thread,
  .memory {
    transition: none;
  }
}
</style>
