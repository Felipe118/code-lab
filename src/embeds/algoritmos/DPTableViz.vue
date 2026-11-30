<script setup lang="ts">
import { computed, ref } from 'vue'
import StepControls from '@/components/controls/StepControls.vue'
import { useStepper } from '@/composables/useStepper'
import { lcsSteps } from '@/lib/algorithms/dp'

const MAX_LENGTH = 9

const props = withDefaults(defineProps<{ a?: string; b?: string }>(), { a: 'ABCBDAB', b: 'BDCABA' })

function clean(text: string): string {
  return text.toUpperCase().replace(/\s+/g, '').slice(0, MAX_LENGTH)
}

const textA = ref(clean(props.a))
const textB = ref(clean(props.b))

const steps = computed(() => lcsSteps(clean(textA.value), clean(textB.value)))
const { index, playing, speed, canAutoplay, current, total, atEnd, play, pause, next, prev, reset } = useStepper(steps)

const a = computed(() => clean(textA.value))
const b = computed(() => clean(textB.value))

function sameCell(cell: readonly [number, number] | null, i: number, j: number): boolean {
  return cell !== null && cell[0] === i && cell[1] === j
}

function cellClasses(i: number, j: number): Record<string, boolean> {
  const step = current.value
  if (!step) return {}
  return {
    current: sameCell(step.cell, i, j),
    source: step.sources.some(([si, sj]) => si === i && sj === j),
    path: step.path.some(([pi, pj]) => pi === i && pj === j),
    empty: step.table[i][j] === null,
    match: sameCell(step.cell, i, j) && step.match === true,
  }
}
</script>

<template>
  <section class="viz" aria-label="Tabela da maior subsequência comum">
    <div class="params">
      <label>
        Texto A
        <input v-model="textA" class="text" type="text" :maxlength="MAX_LENGTH" spellcheck="false" autocomplete="off" />
      </label>
      <label>
        Texto B
        <input v-model="textB" class="text" type="text" :maxlength="MAX_LENGTH" spellcheck="false" autocomplete="off" />
      </label>
      <span class="muted hint">Até {{ MAX_LENGTH }} caracteres cada.</span>
    </div>

    <template v-if="current">
      <div class="table-wrap">
        <table :aria-label="`Tabela de programação dinâmica entre ${a} e ${b}`">
          <thead>
            <tr>
              <th scope="col" class="corner" />
              <th scope="col" class="head">∅</th>
              <th v-for="(char, j) in b" :key="`b${j}`" scope="col" class="head">{{ char }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in current.table" :key="`r${i}`">
              <th scope="row" class="head">{{ i === 0 ? '∅' : a[i - 1] }}</th>
              <td v-for="(value, j) in row" :key="`c${i}-${j}`" :class="cellClasses(i, j)">
                {{ value === null ? '' : value }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="legend muted">
        <span class="chip c-current" aria-hidden="true" /> célula calculada ·
        <span class="chip c-source" aria-hidden="true" /> células usadas no cálculo ·
        <span class="chip c-path" aria-hidden="true" /> caminho da reconstrução. Contorno grosso = caracteres coincidentes.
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

      <p class="result">
        Subsequência montada: <strong class="lcs">{{ current.lcs === '' ? '—' : current.lcs }}</strong>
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
  gap: var(--space-3) var(--space-4);
  margin-bottom: var(--space-4);
}

.params label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

.text {
  width: 9.5rem;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.hint {
  font-size: 0.85rem;
}

.table-wrap {
  overflow-x: auto;
}

table {
  border-collapse: separate;
  border-spacing: 3px;
  margin: 0 auto;
  font-family: var(--font-mono);
}

th,
td {
  width: 2.4rem;
  height: 2.4rem;
  text-align: center;
  border-radius: var(--radius);
}

.head {
  color: var(--accent);
  font-weight: 700;
}

td {
  background: var(--surface-2);
  border: 2px solid transparent;
  transition: background 0.15s;
}

td.empty {
  background: transparent;
  border: 1px dashed var(--border);
}

td.source {
  background: var(--accent-soft);
  border-color: var(--accent);
}

td.path {
  background: var(--ok);
  border-color: var(--ok);
  color: var(--bg);
  font-weight: 700;
}

td.current {
  background: var(--warn);
  border-color: var(--warn);
  color: var(--bg);
  font-weight: 700;
}

td.match {
  border-width: 4px;
  border-color: var(--text);
}

.legend {
  margin: var(--space-3) 0 0;
  font-size: 0.8rem;
}

.chip {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.c-current {
  background: var(--warn);
}

.c-source {
  background: var(--accent-soft);
  border: 1px solid var(--accent);
}

.c-path {
  background: var(--ok);
}

.message {
  min-height: 3em;
  margin: var(--space-3) 0;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.result {
  margin: var(--space-3) 0 0;
}

.lcs {
  font-family: var(--font-mono);
  letter-spacing: 0.15em;
}
</style>
