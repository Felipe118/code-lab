<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { cpuSteps, formatInstruction, loopProgram, sumProgram, type Phase } from '@/lib/arquitetura/cpu'

type ProgramKind = 'sum' | 'loop'

const PHASES: { id: Phase; label: string }[] = [
  { id: 'fetch', label: 'Fetch' },
  { id: 'decode', label: 'Decode' },
  { id: 'execute', label: 'Execute' },
  { id: 'writeback', label: 'Write back' },
]

const props = withDefaults(defineProps<{ program?: ProgramKind }>(), { program: 'sum' })

const kind = ref<ProgramKind>(props.program)
const a = ref(3)
const b = ref(4)
const n = ref(3)

function clampInt(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min
}

const program = computed(() =>
  kind.value === 'sum' ? sumProgram(clampInt(a.value, -99, 99), clampInt(b.value, -99, 99)) : loopProgram(clampInt(n.value, 1, 6)),
)
const steps = computed(() => cpuSteps(program.value))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const previous = computed(() => (index.value > 0 ? steps.value[index.value - 1] : undefined))
const resultAddress = 2

/**
 * Linha da instrução em andamento: o PC do último fetch menos 1 (o fetch já avançou o PC).
 * Um salto pode mudar o PC depois, por isso a linha vem do fetch, não do PC atual.
 */
const currentLine = computed(() => {
  if (current.value?.phase === 'start' || current.value?.phase === 'halt') return -1
  for (let i = index.value; i >= 0; i -= 1) {
    const step = steps.value[i]
    if (step.phase === 'fetch') return step.pc - 1
  }
  return -1
})

function phaseClass(id: Phase): Record<string, boolean> {
  const step = current.value
  return { active: step?.phase === id }
}

const phaseDone = computed(() => (current.value?.phase === 'halt' ? 'Fim do programa' : ''))
</script>

<template>
  <section class="viz" aria-label="Visualização do ciclo fetch-decode-execute">
    <div class="params">
      <label>
        Programa
        <select v-model="kind">
          <option value="sum">c = a + b</option>
          <option value="loop">Soma 1 + 2 + ... + n (laço)</option>
        </select>
      </label>
      <template v-if="kind === 'sum'">
        <label>a <input v-model.number="a" type="number" min="-99" max="99" class="num" /></label>
        <label>b <input v-model.number="b" type="number" min="-99" max="99" class="num" /></label>
      </template>
      <label v-else>n <input v-model.number="n" type="number" min="1" max="6" class="num" /></label>
    </div>

    <template v-if="current">
      <div class="layout">
        <div>
          <h4 class="title">Programa na memória</h4>
          <ol class="code" aria-label="Instruções do programa">
            <li v-for="(instruction, i) in program.code" :key="i" :class="{ here: i === currentLine, next: i === current.pc && i !== currentLine }">
              <span class="addr">{{ i }}</span>
              <code>{{ formatInstruction(instruction) }}</code>
              <span v-if="i === current.pc" class="tag">PC</span>
            </li>
          </ol>
        </div>

        <div>
          <h4 class="title">CPU</h4>
          <ol class="phases" aria-label="Fases do ciclo">
            <li v-for="p in PHASES" :key="p.id" :class="phaseClass(p.id)" :aria-current="current.phase === p.id ? 'step' : undefined">
              {{ p.label }}
            </li>
          </ol>
          <dl class="regs">
            <div class="reg special">
              <dt>PC</dt>
              <dd>{{ current.pc }}</dd>
            </div>
            <div class="reg special wide">
              <dt>IR</dt>
              <dd>{{ current.ir ?? '-' }}</dd>
            </div>
            <div v-for="(value, r) in current.registers" :key="r" class="reg" :class="{ changed: current.changed.register === r }">
              <dt>R{{ r }}</dt>
              <dd>{{ value }}</dd>
            </div>
          </dl>
        </div>

        <div>
          <h4 class="title">Memória (dados)</h4>
          <dl class="mem">
            <div v-for="(value, i) in current.memory" :key="i" class="reg" :class="{ changed: current.changed.memory === i }">
              <dt>[{{ i }}]</dt>
              <dd>{{ value }}</dd>
            </div>
          </dl>
          <p class="muted small">O resultado fica em [{{ resultAddress }}].</p>
        </div>
      </div>

      <p class="message" role="status" aria-live="polite">
        {{ current.message }}
        <strong v-if="phaseDone"> {{ phaseDone }}.</strong>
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
          <dt>Pulsos de clock</dt>
          <dd>{{ current.cycles }}</dd>
        </div>
        <div>
          <dt>Instruções concluídas</dt>
          <dd>{{ current.instructions }}</dd>
        </div>
        <div>
          <dt>Ciclos por instrução</dt>
          <dd>{{ current.instructions === 0 ? '-' : (current.cycles / current.instructions).toFixed(1) }}</dd>
        </div>
      </dl>
      <p v-if="previous && previous.pc !== current.pc && current.phase === 'execute'" class="muted small">
        O PC mudou de {{ previous.pc }} para {{ current.pc }}: foi um salto.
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
  width: 4.5rem;
}

.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: var(--space-4);
}

.title {
  margin: 0 0 var(--space-2);
  font-size: 0.85rem;
  color: var(--muted);
}

.code {
  margin: 0;
  padding: 0;
  list-style: none;
}

.code li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border: 2px solid transparent;
  border-radius: var(--radius);
}

.code li.here {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.code li.next {
  border-color: var(--border);
}

.addr {
  width: 1.2rem;
  font-size: 0.75rem;
  color: var(--muted);
}

.tag {
  margin-left: auto;
  padding: 0 var(--space-2);
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--accent-contrast);
  background: var(--accent);
  border-radius: var(--radius);
}

.phases {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin: 0 0 var(--space-3);
  padding: 0;
  list-style: none;
}

.phases li {
  padding: var(--space-1) var(--space-2);
  font-size: 0.8rem;
  color: var(--muted);
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: background 0.2s, border-color 0.2s;
}

.phases li.active {
  font-weight: 700;
  color: var(--accent-contrast);
  background: var(--accent);
  border-color: var(--accent);
}

.regs,
.mem {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
}

.reg {
  min-width: 3.5rem;
  padding: var(--space-1) var(--space-2);
  text-align: center;
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  transition: background 0.2s, border-color 0.2s;
}

.reg.wide {
  flex-basis: 100%;
  text-align: left;
}

.reg dt {
  font-size: 0.7rem;
  color: var(--muted);
}

.reg dd {
  margin: 0;
  font-family: var(--font-mono);
  font-weight: 700;
}

.reg.changed {
  background: var(--accent-soft);
  border-color: var(--ok);
}

.small {
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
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
  .phases li,
  .reg {
    transition: none;
  }
}
</style>
