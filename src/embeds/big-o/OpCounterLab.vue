<script lang="ts">
let sequence = 0
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import LineChart from '@/components/controls/LineChart.vue'
import { formatCount, type ChartSeries } from '@/lib/chart'
import { estimateGrowth, GROWTH, type Measurement } from '@/lib/complexity'
import { runCode } from '@/lib/runner/runCode'

interface Preset {
  label: string
  base: number
  code: string
}

const PRESETS: readonly Preset[] = [
  {
    label: 'O(1): acesso direto',
    base: 10,
    code: `function algoritmo(n) {
  op() // uma única operação, não importa o n
  return n * 2
}`,
  },
  {
    label: 'O(log n): dividir ao meio',
    base: 10,
    code: `function algoritmo(n) {
  let passos = 0
  while (n > 1) {
    n = Math.floor(n / 2)
    op()
    passos++
  }
  return passos
}`,
  },
  {
    label: 'O(n): um laço',
    base: 10,
    code: `function algoritmo(n) {
  let soma = 0
  for (let i = 0; i < n; i++) {
    soma += i
    op() // conta cada iteração
  }
  return soma
}`,
  },
  {
    label: 'O(n log n): laço com divisões',
    base: 10,
    code: `function algoritmo(n) {
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < n; j *= 2) {
      op()
    }
  }
}`,
  },
  {
    label: 'O(n²): laços aninhados',
    base: 10,
    code: `function algoritmo(n) {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      op()
    }
  }
}`,
  },
  {
    label: 'O(2ⁿ): Fibonacci recursivo',
    base: 1,
    code: `function algoritmo(n) {
  function fib(k) {
    op() // uma chamada
    return k < 2 ? k : fib(k - 1) + fib(k - 2)
  }
  return fib(n)
}`,
  },
]

const SIZE_STEPS = 8
const BASES = [1, 10, 100, 1000]
const TIMEOUT_MS = 2000

const uid = `oplab-${++sequence}`

const presetIndex = ref(2)
const code = ref(PRESETS[2].code)
const base = ref(PRESETS[2].base)
const running = ref(false)
const status = ref('')
const failure = ref<string | null>(null)
const rows = ref<Array<Measurement & { ms: number }>>([])
const logScale = ref(false)
let runToken = 0

const sizes = computed(() => Array.from({ length: SIZE_STEPS }, (_, i) => base.value * 2 ** i))
const estimate = computed(() => estimateGrowth(rows.value))
const hasOps = computed(() => rows.value.some((row) => row.ops > 0))

// Curvas teóricas escaladas para passar pelo último ponto medido, assim só a forma é comparada.
const SHOWN_CURVES = ['1', 'logn', 'n', 'nlogn', 'n2']
const series = computed<ChartSeries[]>(() => {
  const measured = rows.value.filter((row) => row.ops > 0)
  if (measured.length === 0) return []
  const last = measured[measured.length - 1]

  const ids = new Set(SHOWN_CURVES)
  if (estimate.value) ids.add(estimate.value.id)

  const curves = GROWTH.filter((growth) => ids.has(growth.id)).flatMap<ChartSeries>((growth) => {
    const anchor = growth.fn(last.n)
    if (!Number.isFinite(anchor) || anchor <= 0) return []
    const scale = last.ops / anchor
    return [
      {
        id: growth.id,
        label: growth.label,
        color: growth.color,
        dashed: true,
        points: measured.map((row) => ({ x: row.n, y: growth.fn(row.n) * scale })),
      },
    ]
  })

  return [
    ...curves,
    {
      id: 'medido',
      label: 'Medido (seu código)',
      color: 'var(--text)',
      thick: true,
      markers: true,
      points: measured.map((row) => ({ x: row.n, y: row.ops })),
    },
  ]
})

function applyPreset(): void {
  const preset = PRESETS[presetIndex.value]
  code.value = preset.code
  base.value = preset.base
  reset()
}

function reset(): void {
  runToken += 1
  running.value = false
  rows.value = []
  failure.value = null
  status.value = ''
}

function cancel(): void {
  runToken += 1
  status.value = 'Execução cancelada.'
  running.value = false
}

async function run(): Promise<void> {
  if (running.value) return
  const token = ++runToken
  running.value = true
  rows.value = []
  failure.value = null

  // O código do usuário define `algoritmo(n)`; o laboratório chama com cada tamanho.
  const source = `${code.value}
;if (typeof algoritmo !== 'function') throw new Error('Defina uma função chamada algoritmo(n).')
return algoritmo(input)`

  for (const n of sizes.value) {
    status.value = `Executando com n = ${formatCount(n)}…`
    const result = await runCode(source, n, TIMEOUT_MS)
    if (token !== runToken) return // cancelado ou reiniciado

    if (!result.ok) {
      failure.value = `n = ${formatCount(n)}: ${result.error}`
      if (rows.value.length > 0) failure.value += ' Os pontos anteriores foram mantidos.'
      break
    }
    rows.value = [...rows.value, { n, ops: result.ops, ms: result.ms }]
  }

  if (token !== runToken) return
  running.value = false
  status.value = failure.value ? '' : 'Concluído.'
}

onBeforeUnmount(() => {
  runToken += 1
})
</script>

<template>
  <section class="lab" :aria-labelledby="`${uid}-title`">
    <h4 :id="`${uid}-title`" class="title">Laboratório: contador de operações</h4>
    <p class="muted intro">
      Escreva uma função <code>algoritmo(n)</code> e chame <code>op()</code> a cada operação que quiser contar. O
      laboratório executa com {{ SIZE_STEPS }} tamanhos de n (cada um o dobro do anterior) e mostra como o custo cresce.
    </p>

    <div class="controls">
      <label>
        Exemplos
        <select v-model.number="presetIndex" @change="applyPreset">
          <option v-for="(preset, i) in PRESETS" :key="preset.label" :value="i">{{ preset.label }}</option>
        </select>
      </label>
      <label>
        n inicial
        <select v-model.number="base" :disabled="running" @change="reset">
          <option v-for="option in BASES" :key="option" :value="option">{{ option }} (até {{ formatCount(option * 2 ** (SIZE_STEPS - 1)) }})</option>
        </select>
      </label>
    </div>

    <label :for="`${uid}-code`" class="sr-only">Código do algoritmo</label>
    <textarea :id="`${uid}-code`" v-model="code" class="editor" rows="10" spellcheck="false" autocomplete="off" />

    <div class="actions">
      <button v-if="!running" type="button" class="btn btn-primary" @click="run">Medir</button>
      <button v-else type="button" class="btn" @click="cancel">Cancelar</button>
      <span class="muted" role="status" aria-live="polite">{{ status }}</span>
    </div>

    <p v-if="failure" class="error" role="alert"><strong>Erro:</strong> {{ failure }}</p>

    <template v-if="rows.length > 0">
      <p v-if="!hasOps" class="warn" role="status">
        Nenhuma operação foi contada. Chame <code>op()</code> dentro do seu código para registrar o custo.
      </p>

      <div v-if="estimate" class="verdict" role="status">
        <strong>Crescimento mais parecido com {{ estimate.label }}.</strong>
        Ao dobrar n, as operações foram multiplicadas por
        <strong>{{ estimate.ratio.toFixed(2).replace('.', ',') }}</strong>
        (expoente local ≈ {{ estimate.exponent.toFixed(2).replace('.', ',') }}). É uma estimativa pela inclinação dos dois
        últimos pontos.
      </div>

      <fieldset v-if="series.length > 0" class="scale">
        <legend>Escala dos eixos</legend>
        <label><input v-model="logScale" type="radio" :value="false" :name="`${uid}-scale`" /> Linear</label>
        <label><input v-model="logScale" type="radio" :value="true" :name="`${uid}-scale`" /> Logarítmica (log-log)</label>
      </fieldset>

      <LineChart
        v-if="series.length > 0"
        :series="series"
        :x-log="logScale"
        :y-log="logScale"
        x-label="n"
        y-label="operações"
        aria-label="Operações medidas comparadas com curvas teóricas escaladas"
      />
      <p class="muted note">
        As curvas tracejadas são classes teóricas ajustadas para passar pelo último ponto medido. Compare a <em>forma</em>:
        a linha contínua deve acompanhar a curva da classe certa.
      </p>

      <table>
        <thead>
          <tr>
            <th scope="col">n</th>
            <th scope="col">Operações</th>
            <th scope="col">Tempo (ms)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.n">
            <td>{{ formatCount(row.n) }}</td>
            <td>{{ formatCount(row.ops) }}</td>
            <td>{{ row.ms.toFixed(2).replace('.', ',') }}</td>
          </tr>
        </tbody>
      </table>
      <p class="muted note">
        O tempo varia com a máquina e com o navegador. As operações contadas por você não: por isso são a base da análise.
      </p>
    </template>
  </section>
</template>

<style scoped>
.lab {
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.title {
  margin: 0 0 var(--space-2);
}

.intro {
  margin: 0 0 var(--space-3);
  font-size: 0.9rem;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-3);
}

.controls label,
.scale label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
}

select {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.editor {
  width: 100%;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--code-bg);
  color: var(--text);
  font-family: var(--font-mono);
  font-size: 0.875rem;
  line-height: 1.5;
  resize: vertical;
}

.actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin: var(--space-3) 0;
}

.error {
  color: var(--err);
}

.warn {
  color: var(--warn);
}

.verdict {
  margin: var(--space-3) 0;
  padding: var(--space-3);
  background: var(--accent-soft);
  border-radius: var(--radius);
}

.scale {
  margin: 0 0 var(--space-2);
  padding: 0;
  border: 0;
}

.scale legend {
  padding: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

.scale label {
  margin-right: var(--space-3);
}

table {
  width: 100%;
  margin-top: var(--space-3);
  border-collapse: collapse;
  font-size: 0.9rem;
}

th,
td {
  padding: var(--space-1) var(--space-3);
  border-bottom: 1px solid var(--border);
  text-align: right;
  font-family: var(--font-mono);
}

th {
  font-family: var(--font-sans);
}

.note {
  font-size: 0.85rem;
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
