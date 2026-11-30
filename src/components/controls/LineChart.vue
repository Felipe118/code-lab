<script lang="ts">
let sequence = 0
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { formatCompact, linearTicks, logTicks, type ChartSeries } from '@/lib/chart'

const props = withDefaults(
  defineProps<{
    series: ChartSeries[]
    xLog?: boolean
    yLog?: boolean
    xLabel?: string
    yLabel?: string
    /** Limite superior do eixo vertical (só escala linear). Curvas acima dele saem do quadro. */
    yMax?: number
    ariaLabel?: string
  }>(),
  { xLog: false, yLog: false, xLabel: 'n', yLabel: 'operações', yMax: undefined, ariaLabel: 'Gráfico de crescimento' },
)

const WIDTH = 640
const HEIGHT = 340
const MARGIN = { left: 64, right: 20, top: 16, bottom: 46 }
const plotWidth = WIDTH - MARGIN.left - MARGIN.right
const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
const clipId = `chart-clip-${++sequence}`

const visible = computed(() =>
  props.series.map((serie) => ({
    ...serie,
    points: serie.points.filter(
      (p) =>
        Number.isFinite(p.x) &&
        Number.isFinite(p.y) &&
        (!props.xLog || p.x > 0) &&
        (!props.yLog || p.y > 0),
    ),
  })),
)

const allPoints = computed(() => visible.value.flatMap((serie) => serie.points))

const xDomain = computed<[number, number]>(() => {
  const xs = allPoints.value.map((p) => p.x)
  if (xs.length === 0) return [0, 1]
  const min = Math.min(...xs)
  const max = Math.max(...xs)
  if (props.xLog) return [10 ** Math.floor(Math.log10(min)), 10 ** Math.ceil(Math.log10(max))]
  return [min, max > min ? max : min + 1]
})

const yDomain = computed<[number, number]>(() => {
  const ys = allPoints.value.map((p) => p.y)
  if (ys.length === 0) return [0, 1]
  const max = props.yMax ?? Math.max(...ys)
  if (props.yLog) {
    const min = Math.min(...ys)
    return [10 ** Math.floor(Math.log10(min)), 10 ** Math.ceil(Math.log10(Math.max(max, min * 10)))]
  }
  return [0, max > 0 ? max : 1]
})

function project(value: number, [min, max]: [number, number], log: boolean): number {
  if (log) {
    const span = Math.log10(max) - Math.log10(min) || 1
    return (Math.log10(value) - Math.log10(min)) / span
  }
  return (value - min) / (max - min || 1)
}

// Limita as coordenadas para curvas explosivas não gerarem números absurdos no SVG (o clip esconde o excesso).
function clamp(value: number): number {
  return Math.max(-5000, Math.min(HEIGHT + 5000, value))
}

function sx(x: number): number {
  return MARGIN.left + project(x, xDomain.value, props.xLog) * plotWidth
}

function sy(y: number): number {
  return clamp(MARGIN.top + plotHeight - project(y, yDomain.value, props.yLog) * plotHeight)
}

const xTicks = computed(() => (props.xLog ? logTicks(...xDomain.value) : linearTicks(...xDomain.value, 6)))
const yTicks = computed(() => (props.yLog ? logTicks(...yDomain.value) : linearTicks(...yDomain.value, 5)))

const lines = computed(() =>
  visible.value.map((serie) => ({
    serie,
    path: serie.points.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' '),
  })),
)
</script>

<template>
  <figure class="chart">
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" :aria-label="ariaLabel" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath :id="clipId">
          <rect :x="MARGIN.left" :y="MARGIN.top" :width="plotWidth" :height="plotHeight" />
        </clipPath>
      </defs>

      <g class="grid">
        <template v-for="tick in yTicks" :key="`y${tick}`">
          <line :x1="MARGIN.left" :x2="WIDTH - MARGIN.right" :y1="sy(tick)" :y2="sy(tick)" />
          <text :x="MARGIN.left - 8" :y="sy(tick)" class="tick" text-anchor="end" dominant-baseline="middle">
            {{ formatCompact(tick) }}
          </text>
        </template>
        <template v-for="tick in xTicks" :key="`x${tick}`">
          <line :x1="sx(tick)" :x2="sx(tick)" :y1="MARGIN.top" :y2="MARGIN.top + plotHeight" />
          <text :x="sx(tick)" :y="MARGIN.top + plotHeight + 16" class="tick" text-anchor="middle">
            {{ formatCompact(tick) }}
          </text>
        </template>
      </g>

      <line class="axis" :x1="MARGIN.left" :x2="MARGIN.left" :y1="MARGIN.top" :y2="MARGIN.top + plotHeight" />
      <line
        class="axis"
        :x1="MARGIN.left"
        :x2="WIDTH - MARGIN.right"
        :y1="MARGIN.top + plotHeight"
        :y2="MARGIN.top + plotHeight"
      />

      <g :clip-path="`url(#${clipId})`">
        <template v-for="{ serie, path } in lines" :key="serie.id">
          <polyline
            :points="path"
            fill="none"
            :style="{ stroke: serie.color }"
            :stroke-width="serie.thick ? 3 : 2"
            :stroke-dasharray="serie.dashed ? '6 4' : undefined"
            stroke-linejoin="round"
          />
          <template v-if="serie.markers">
            <circle
              v-for="(p, i) in serie.points"
              :key="i"
              :cx="sx(p.x)"
              :cy="sy(p.y)"
              r="4"
              :style="{ fill: serie.color }"
            />
          </template>
        </template>
      </g>

      <text class="axis-label" :x="MARGIN.left + plotWidth / 2" :y="HEIGHT - 6" text-anchor="middle">
        {{ xLabel }}{{ xLog ? ' (escala log)' : '' }}
      </text>
      <text
        class="axis-label"
        :transform="`translate(14 ${MARGIN.top + plotHeight / 2}) rotate(-90)`"
        text-anchor="middle"
      >
        {{ yLabel }}{{ yLog ? ' (escala log)' : '' }}
      </text>
    </svg>

    <figcaption class="legend">
      <span v-for="serie in series" :key="serie.id" class="legend-item">
        <svg width="26" height="10" aria-hidden="true">
          <line
            x1="0"
            y1="5"
            x2="26"
            y2="5"
            stroke-width="3"
            :stroke-dasharray="serie.dashed ? '6 4' : undefined"
            :style="{ stroke: serie.color }"
          />
        </svg>
        {{ serie.label }}
      </span>
    </figcaption>
  </figure>
</template>

<style scoped>
.chart {
  margin: 0;
}

svg {
  display: block;
  width: 100%;
  height: auto;
}

.grid line {
  stroke: var(--border);
  stroke-width: 1;
}

.axis {
  stroke: var(--muted);
  stroke-width: 1.5;
}

.tick {
  fill: var(--muted);
  font-size: 11px;
}

.axis-label {
  fill: var(--muted);
  font-size: 12px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin-top: var(--space-2);
  font-size: 0.85rem;
}

.legend-item {
  display: inline-flex;
  white-space: nowrap;
  align-items: center;
  gap: var(--space-2);
}
</style>
