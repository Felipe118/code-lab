<script setup lang="ts">
import { computed, ref } from 'vue'
import LineChart from '@/components/controls/LineChart.vue'
import type { ChartSeries } from '@/lib/chart'
import { formatCount } from '@/lib/chart'
import { GROWTH, type GrowthId } from '@/lib/complexity'

const MIN_N = 5
const MAX_N = 100

const props = withDefaults(
  defineProps<{
    /** Maior n do gráfico (5 a 100). */
    max?: number
    /** Curvas exibidas no início. Ids: 1, logn, n, nlogn, n2, n3, 2n, nfact. */
    curves?: string[]
  }>(),
  { max: 30, curves: () => ['1', 'logn', 'n', 'nlogn', 'n2', '2n'] },
)

const maxN = ref(Math.min(MAX_N, Math.max(MIN_N, Math.round(props.max))))
const currentN = ref(Math.min(10, maxN.value))
const logScale = ref(false)

const known = new Set<string>(GROWTH.map((growth) => growth.id))
const selected = ref<GrowthId[]>(props.curves.filter((id): id is GrowthId => known.has(id)))

const active = computed(() => GROWTH.filter((growth) => selected.value.includes(growth.id)))

const series = computed<ChartSeries[]>(() =>
  active.value.map((growth) => ({
    id: growth.id,
    label: growth.label,
    color: growth.color,
    thick: true,
    points: Array.from({ length: maxN.value }, (_, i) => ({ x: i + 1, y: growth.fn(i + 1) })),
  })),
)

// Na escala linear, curvas explosivas sairiam do gráfico e achatariam as demais:
// o teto vem das curvas polinomiais e as explosivas "estouram" o quadro.
const yMax = computed<number | undefined>(() => {
  if (logScale.value) return undefined
  const polynomial = active.value.filter((growth) => !growth.explosive)
  const base = polynomial.length > 0 ? polynomial : active.value
  const top = Math.max(...base.map((growth) => growth.fn(maxN.value)))
  return Number.isFinite(top) && top > 0 ? top * 1.05 : undefined
})

const rows = computed(() => active.value.map((growth) => ({ growth, value: growth.fn(currentN.value) })))

function onMaxChange(): void {
  if (currentN.value > maxN.value) currentN.value = maxN.value
}
</script>

<template>
  <section class="viz" aria-label="Comparação de classes de crescimento">
    <div class="params">
      <label>
        Maior n do gráfico: <strong>{{ maxN }}</strong>
        <input v-model.number="maxN" type="range" :min="MIN_N" :max="MAX_N" @input="onMaxChange" />
      </label>
      <fieldset class="scale">
        <legend>Eixo vertical</legend>
        <label><input v-model="logScale" type="radio" :value="false" name="scale" /> Linear</label>
        <label><input v-model="logScale" type="radio" :value="true" name="scale" /> Logarítmico</label>
      </fieldset>
    </div>

    <fieldset class="curves">
      <legend>Curvas</legend>
      <label v-for="growth in GROWTH" :key="growth.id" class="curve">
        <input v-model="selected" type="checkbox" :value="growth.id" />
        <span class="swatch" :style="{ background: growth.color }" aria-hidden="true" />
        {{ growth.label }}
      </label>
    </fieldset>

    <LineChart
      v-if="series.length > 0"
      :series="series"
      :y-log="logScale"
      :y-max="yMax"
      x-label="n (tamanho da entrada)"
      y-label="operações"
      aria-label="Operações em função de n para as classes de crescimento selecionadas"
    />
    <p v-else class="muted">Selecione ao menos uma curva.</p>

    <p v-if="!logScale && active.some((g) => g.explosive)" class="muted note">
      Na escala linear as curvas explosivas (2ⁿ, n!) saem do quadro quase de imediato. Troque para logarítmica para vê-las.
    </p>

    <div v-if="rows.length > 0" class="values">
      <label>
        Valores para n = <strong>{{ currentN }}</strong>
        <input v-model.number="currentN" type="range" min="1" :max="maxN" />
      </label>
      <table>
        <thead>
          <tr>
            <th scope="col">Classe</th>
            <th scope="col">Operações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.growth.id">
            <th scope="row">
              <span class="swatch" :style="{ background: row.growth.color }" aria-hidden="true" />
              {{ row.growth.label }}
            </th>
            <td>{{ formatCount(row.value) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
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
  align-items: flex-end;
  gap: var(--space-5);
  margin-bottom: var(--space-3);
}

label {
  font-size: 0.9rem;
}

fieldset {
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  padding: 0;
  margin-bottom: var(--space-1);
  font-size: 0.8rem;
  color: var(--muted);
}

.scale label {
  margin-right: var(--space-3);
}

.curves {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  margin-bottom: var(--space-3);
}

.curves legend {
  flex-basis: 100%;
}

.curve {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.note {
  font-size: 0.85rem;
}

.values {
  margin-top: var(--space-4);
}

table {
  width: 100%;
  margin-top: var(--space-2);
  border-collapse: collapse;
  font-size: 0.9rem;
}

th,
td {
  padding: var(--space-1) var(--space-3);
  border-bottom: 1px solid var(--border);
  text-align: left;
}

td {
  font-family: var(--font-mono);
  text-align: right;
}
</style>
