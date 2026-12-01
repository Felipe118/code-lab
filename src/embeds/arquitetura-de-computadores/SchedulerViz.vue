<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import {
  average,
  schedulerMetrics,
  schedulerSteps,
  type Proc,
  type SchedulerAlgorithm,
} from '@/lib/arquitetura/scheduler'

const props = withDefaults(defineProps<{ algorithm?: SchedulerAlgorithm; quantum?: number }>(), {
  algorithm: 'rr',
  quantum: 2,
})

const DEFAULTS: Proc[] = [
  { name: 'A', arrival: 0, burst: 5 },
  { name: 'B', arrival: 0, burst: 3 },
  { name: 'C', arrival: 0, burst: 1 },
]

const algorithm = ref<SchedulerAlgorithm>(props.algorithm)
const quantum = ref(props.quantum)
const procs = ref<Proc[]>(DEFAULTS.map((p) => ({ ...p })))

function clampInt(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min
}

const cleanProcs = computed<Proc[]>(() =>
  procs.value.map((p) => ({ name: p.name, arrival: clampInt(p.arrival, 0, 10), burst: clampInt(p.burst, 1, 8) })),
)
const steps = computed(() => schedulerSteps(cleanProcs.value, algorithm.value, clampInt(quantum.value, 1, 6)))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const horizon = computed(() => steps.value[steps.value.length - 1].gantt.length)
const metrics = computed(() => (current.value ? schedulerMetrics(cleanProcs.value, current.value.completion) : []))
const allDone = computed(() => current.value?.done === true)
const avgWait = computed(() => average(metrics.value.map((m) => m.waiting)))
const avgTurnaround = computed(() => average(metrics.value.map((m) => m.turnaround)))

function restore(): void {
  algorithm.value = props.algorithm
  quantum.value = props.quantum
  procs.value = DEFAULTS.map((p) => ({ ...p }))
}

type ProcState = 'executando' | 'pronto' | 'terminado' | 'esperando'

function procState(name: string): ProcState {
  const step = current.value
  if (!step) return 'esperando'
  if (step.completion[name] !== undefined) return 'terminado'
  if (step.queue.includes(name)) return 'pronto'
  if (step.running === name) return 'executando'
  return 'esperando'
}

const STATE_LABEL: Record<ProcState, string> = {
  executando: 'executando',
  pronto: 'pronto',
  terminado: 'terminado',
  esperando: 'ainda não chegou',
}
</script>

<template>
  <section class="viz" aria-label="Visualização de escalonamento de processos">
    <div class="params">
      <label>
        Algoritmo
        <select v-model="algorithm">
          <option value="fcfs">FCFS (ordem de chegada)</option>
          <option value="sjf">SJF (mais curto primeiro)</option>
          <option value="rr">Round robin</option>
        </select>
      </label>
      <label v-if="algorithm === 'rr'">
        Quantum: <strong>{{ quantum }}</strong>
        <input v-model.number="quantum" type="range" min="1" max="6" />
      </label>
      <button type="button" class="btn" @click="restore">Restaurar</button>
    </div>

    <table class="procs">
      <caption class="sr-only">
        Processos: chegada, duração, tempo restante e situação
      </caption>
      <thead>
        <tr>
          <th scope="col">Processo</th>
          <th scope="col">Chegada</th>
          <th scope="col">Duração</th>
          <th scope="col">Falta</th>
          <th scope="col">Situação</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(p, i) in procs" :key="p.name">
          <th scope="row">{{ p.name }}</th>
          <td><input v-model.number="procs[i].arrival" type="number" min="0" max="10" class="num" :aria-label="`Chegada de ${p.name}`" /></td>
          <td><input v-model.number="procs[i].burst" type="number" min="1" max="8" class="num" :aria-label="`Duração de ${p.name}`" /></td>
          <td class="mono">{{ current?.remaining[p.name] ?? '' }}</td>
          <td>
            <span class="state" :class="procState(p.name)">{{ STATE_LABEL[procState(p.name)] }}</span>
          </td>
        </tr>
      </tbody>
    </table>

    <template v-if="current">
      <h4 class="title">Linha do tempo (cada quadrado é uma unidade de tempo)</h4>
      <ol class="gantt" aria-label="Linha do tempo de execução">
        <li
          v-for="i in horizon"
          :key="i"
          class="slot"
          :class="{ filled: i - 1 < current.gantt.length, idle: i - 1 < current.gantt.length && current.gantt[i - 1] === null, last: i - 1 === current.gantt.length - 1 }"
        >
          <span class="who">{{ i - 1 < current.gantt.length ? (current.gantt[i - 1] ?? '·') : '' }}</span>
          <span class="t">{{ i - 1 }}</span>
        </li>
      </ol>

      <div class="queue">
        <span class="title inline">Fila de prontos:</span>
        <ol class="chips" aria-label="Fila de prontos">
          <li v-for="(name, i) in current.queue" :key="`${name}-${i}`" class="chip">{{ name }}</li>
          <li v-if="current.queue.length === 0" class="empty muted">vazia</li>
        </ol>
        <span class="title inline">CPU:</span>
        <span class="cpu" :class="{ busy: current.running !== null && !allDone }">{{ allDone ? 'livre' : (current.running ?? 'livre') }}</span>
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
          <dt>Tempo</dt>
          <dd>{{ current.time }}</dd>
        </div>
        <div>
          <dt>Trocas de contexto</dt>
          <dd>{{ current.contextSwitches }}</dd>
        </div>
        <div>
          <dt>Espera média</dt>
          <dd>{{ metrics.length ? avgWait.toFixed(2) : '-' }}</dd>
        </div>
        <div>
          <dt>Retorno médio</dt>
          <dd>{{ metrics.length ? avgTurnaround.toFixed(2) : '-' }}</dd>
        </div>
      </dl>
      <p class="muted small">
        Espera = tempo na fila de prontos. Retorno = término menos chegada. As médias consideram só os processos já
        terminados.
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

.params select,
.num {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.num {
  width: 4.2rem;
}

.procs {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.procs th,
.procs td {
  padding: var(--space-1) var(--space-2);
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.mono {
  font-family: var(--font-mono);
}

.state {
  font-size: 0.8rem;
  color: var(--muted);
}

.state.executando {
  font-weight: 700;
  color: var(--accent);
}

.state.pronto {
  color: var(--warn);
}

.state.terminado {
  color: var(--ok);
}

.title {
  margin: var(--space-4) 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.title.inline {
  margin: 0;
}

.gantt {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 2rem;
  padding-top: var(--space-1);
  border: 2px dashed var(--border);
  border-radius: var(--radius);
}

.slot.filled {
  background: var(--accent-soft);
  border: 2px solid var(--accent);
}

.slot.idle {
  background: var(--surface-2);
  border-color: var(--border);
}

.slot.last {
  border-color: var(--ok);
}

.who {
  min-height: 1.4em;
  font-family: var(--font-mono);
  font-weight: 700;
}

.t {
  font-size: 0.65rem;
  color: var(--muted);
}

.queue {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.chips {
  display: flex;
  gap: var(--space-1);
  min-width: 6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.chip {
  padding: 0 var(--space-3);
  font-family: var(--font-mono);
  font-weight: 700;
  background: var(--surface-2);
  border: 2px solid var(--warn);
  border-radius: var(--radius);
}

.empty {
  font-size: 0.85rem;
}

.cpu {
  padding: 0 var(--space-3);
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--muted);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.cpu.busy {
  color: var(--accent-contrast);
  background: var(--accent);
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
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
