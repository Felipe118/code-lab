<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  bitsToFloat,
  bitsToHex,
  decomposeBits,
  describeFloat,
  exactDecimal,
  floatToBits,
  fromBits,
  intRange,
  toBits,
  wrapToBits,
  type FloatFormat,
} from '@/lib/arquitetura/ieee754'

type Mode = 'int' | 'float'

const props = withDefaults(defineProps<{ mode?: Mode }>(), { mode: 'int' })

const INT_WIDTHS = [4, 8, 16] as const
const FLOAT_PRESETS = ['0.1', '0.5', '1', '-5.75', '0.30000000000000004', '1e-320', 'Infinity', 'NaN']

const mode = ref<Mode>(props.mode)

/* ---------- inteiros ---------- */
const width = ref<number>(8)
const signed = ref(true)
const intText = ref('-5')
const intBits = ref(toBits(-5, 8, true))
const intNote = ref('')

function applyIntText(): void {
  const text = intText.value.trim()
  if (!/^-?\d+$/.test(text)) {
    intNote.value = 'Digite um número inteiro.'
    return
  }
  const value = Number(text)
  if (!Number.isSafeInteger(value)) {
    intNote.value = 'Número grande demais para este laboratório.'
    return
  }
  const { min, max } = intRange(width.value, signed.value)
  const wrapped = wrapToBits(value, width.value, signed.value)
  intBits.value = toBits(wrapped, width.value, signed.value)
  intNote.value =
    value < min || value > max
      ? `Overflow: ${value} não cabe em ${width.value} bits ${signed.value ? 'com' : 'sem'} sinal (faixa ${min} a ${max}). O valor deu a volta e virou ${wrapped}.`
      : ''
}

const intValue = computed(() => fromBits(intBits.value, signed.value))
const intHex = computed(() => bitsToHex(intBits.value))
const intRangeText = computed(() => {
  const { min, max } = intRange(width.value, signed.value)
  return `${min} a ${max}`
})
const intTerms = computed(() => {
  const n = width.value
  return intBits.value
    .split('')
    .map((bit, i) => {
      const weight = 2 ** (n - 1 - i)
      return bit === '1' ? (signed.value && i === 0 ? -weight : weight) : null
    })
    .filter((w): w is number => w !== null)
})
const intSum = computed(() => (intTerms.value.length ? intTerms.value.join(' + ').replace(/\+ -/g, '- ') : '0'))

function toggleIntBit(i: number): void {
  const bits = intBits.value.split('')
  bits[i] = bits[i] === '1' ? '0' : '1'
  intBits.value = bits.join('')
  intText.value = String(fromBits(intBits.value, signed.value))
  intNote.value = ''
}

watch([width, signed], applyIntText)

/* ---------- ponto flutuante ---------- */
const format = ref<FloatFormat>(64)
const floatText = ref('0.1')
const floatBits = ref(floatToBits(0.1, 64))
const floatNote = ref('')

function applyFloatText(): void {
  const text = floatText.value.trim()
  const x = Number(text)
  if (text === '' || (Number.isNaN(x) && text !== 'NaN')) {
    floatNote.value = 'Digite um número (por exemplo 0.1, -5.75, 1e-7, Infinity ou NaN).'
    return
  }
  floatNote.value = ''
  floatBits.value = floatToBits(x, format.value)
}

function toggleFloatBit(i: number): void {
  const bits = floatBits.value.split('')
  bits[i] = bits[i] === '1' ? '0' : '1'
  floatBits.value = bits.join('')
  floatText.value = String(bitsToFloat(floatBits.value, format.value))
  floatNote.value = ''
}

function usePreset(text: string): void {
  floatText.value = text
  applyFloatText()
}

watch(format, applyFloatText)

const parts = computed(() => decomposeBits(floatBits.value, format.value))
const formula = computed(() => describeFloat(parts.value, format.value))
const stored = computed(() => exactDecimal(parts.value.value))
const typedNumber = computed(() => Number(floatText.value.trim()))
const isExact = computed(() => {
  const typed = typedNumber.value
  if (!Number.isFinite(typed) || !Number.isFinite(parts.value.value)) return true
  return typed === parts.value.value
})

function floatBitGroup(i: number): 'sign' | 'exp' | 'man' {
  if (i === 0) return 'sign'
  return i <= parts.value.exponentBits.length ? 'exp' : 'man'
}

function reset(): void {
  mode.value = props.mode
  width.value = 8
  signed.value = true
  intText.value = '-5'
  intBits.value = toBits(-5, 8, true)
  intNote.value = ''
  format.value = 64
  floatText.value = '0.1'
  floatBits.value = floatToBits(0.1, 64)
  floatNote.value = ''
}
</script>

<template>
  <section class="lab" aria-label="Laboratório de bits: inteiros e ponto flutuante">
    <div class="tabs" role="group" aria-label="Tipo de número">
      <button type="button" class="btn" :class="{ 'btn-primary': mode === 'int' }" :aria-pressed="mode === 'int'" @click="mode = 'int'">
        Inteiros
      </button>
      <button type="button" class="btn" :class="{ 'btn-primary': mode === 'float' }" :aria-pressed="mode === 'float'" @click="mode = 'float'">
        Ponto flutuante (IEEE 754)
      </button>
      <button type="button" class="btn reset" @click="reset">Restaurar</button>
    </div>

    <!-- Inteiros -->
    <div v-if="mode === 'int'">
      <div class="params">
        <label>
          Largura
          <select v-model.number="width">
            <option v-for="w in INT_WIDTHS" :key="w" :value="w">{{ w }} bits</option>
          </select>
        </label>
        <label class="check"><input v-model="signed" type="checkbox" /> Com sinal (complemento de dois)</label>
        <label>
          Valor decimal
          <input v-model="intText" class="text" inputmode="numeric" aria-describedby="int-note" @input="applyIntText" />
        </label>
      </div>

      <ol class="bits" aria-label="Bits do número, do mais significativo ao menos significativo">
        <li v-for="(bit, i) in intBits.split('')" :key="i">
          <button
            type="button"
            class="bit"
            :class="{ on: bit === '1', neg: signed && i === 0 }"
            :aria-pressed="bit === '1'"
            :aria-label="`Bit ${width - 1 - i}, peso ${signed && i === 0 ? '-' : ''}${2 ** (width - 1 - i)}, vale ${bit}`"
            @click="toggleIntBit(i)"
          >
            {{ bit }}
          </button>
          <span class="weight" aria-hidden="true">{{ signed && i === 0 ? '-' : '' }}{{ 2 ** (width - 1 - i) }}</span>
        </li>
      </ol>

      <p id="int-note" class="note" :class="{ warn: intNote }" role="status" aria-live="polite">{{ intNote }}</p>

      <dl class="stats">
        <div>
          <dt>Valor</dt>
          <dd>{{ intValue }}</dd>
        </div>
        <div>
          <dt>Hexadecimal</dt>
          <dd>0x{{ intHex }}</dd>
        </div>
        <div>
          <dt>Faixa</dt>
          <dd class="small">{{ intRangeText }}</dd>
        </div>
      </dl>
      <p class="muted calc">Soma dos pesos dos bits ligados: <code>{{ intSum }} = {{ intValue }}</code></p>
      <p class="muted hint">Clique em um bit para invertê-lo. Digite 128 com 8 bits e sinal para ver o overflow.</p>
    </div>

    <!-- Ponto flutuante -->
    <div v-else>
      <div class="params">
        <label>
          Formato
          <select v-model.number="format">
            <option :value="32">float (32 bits)</option>
            <option :value="64">double (64 bits)</option>
          </select>
        </label>
        <label>
          Número
          <input v-model="floatText" class="text" aria-describedby="float-note" @input="applyFloatText" />
        </label>
      </div>
      <div class="presets" role="group" aria-label="Exemplos prontos">
        <button v-for="p in FLOAT_PRESETS" :key="p" type="button" class="btn preset" @click="usePreset(p)">{{ p }}</button>
      </div>

      <ol class="bits float" aria-label="Bits do número: sinal, expoente e mantissa">
        <li v-for="(bit, i) in floatBits.split('')" :key="i" :class="`g-${floatBitGroup(i)}`">
          <button
            type="button"
            class="bit"
            :class="[{ on: bit === '1' }, `g-${floatBitGroup(i)}`]"
            :aria-pressed="bit === '1'"
            :aria-label="`${floatBitGroup(i) === 'sign' ? 'Sinal' : floatBitGroup(i) === 'exp' ? 'Expoente' : 'Mantissa'}, posição ${i}, vale ${bit}`"
            @click="toggleFloatBit(i)"
          >
            {{ bit }}
          </button>
        </li>
      </ol>
      <p class="legend muted">
        <span class="chip g-sign">sinal (1)</span>
        <span class="chip g-exp">expoente ({{ parts.exponentBits.length }})</span>
        <span class="chip g-man">mantissa ({{ parts.mantissaBits.length }})</span>
      </p>

      <p id="float-note" class="note" :class="{ warn: floatNote }" role="status" aria-live="polite">{{ floatNote }}</p>

      <dl class="stats">
        <div>
          <dt>Sinal</dt>
          <dd>{{ parts.sign }}</dd>
        </div>
        <div>
          <dt>Campo do expoente</dt>
          <dd>{{ parts.exponentField }}</dd>
        </div>
        <div>
          <dt>Expoente real</dt>
          <dd>{{ parts.kind === 'normal' || parts.kind === 'subnormal' ? parts.exponent : '-' }}</dd>
        </div>
      </dl>
      <p class="calc">{{ formula }}</p>
      <p class="calc">
        Valor guardado: <code class="stored">{{ stored }}</code>
      </p>
      <p v-if="!isExact" class="note warn">
        O valor digitado ({{ floatText }}) não existe neste formato. O computador guardou o mais próximo que cabe.
      </p>
      <p v-else-if="floatNote === ''" class="note ok">O valor digitado é representado exatamente.</p>
      <p class="muted hint">Clique em um bit para invertê-lo. Em 64 bits, 0.1 + 0.2 é {{ 0.1 + 0.2 }}.</p>
    </div>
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

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.reset {
  margin-left: auto;
}

.params {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-3);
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
  width: 14rem;
  font-family: var(--font-mono);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.preset {
  font-family: var(--font-mono);
  font-size: 0.8rem;
}

.bits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

.bits li {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.bit {
  width: 2rem;
  padding: var(--space-2) 0;
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--muted);
  background: var(--surface-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.bit.on {
  color: var(--accent-contrast);
  background: var(--accent);
  border-color: var(--accent);
}

.bit.neg.on {
  background: var(--err);
  border-color: var(--err);
}

.bits.float .bit {
  width: 1.45rem;
  padding: var(--space-1) 0;
  font-size: 0.8rem;
}

.bit.g-sign.on {
  background: var(--err);
  border-color: var(--err);
}

.bit.g-exp.on {
  background: var(--warn);
  border-color: var(--warn);
}

.bit.g-man.on {
  background: var(--accent);
  border-color: var(--accent);
}

.bit.g-sign:not(.on) {
  border-color: var(--err);
}

.bit.g-exp:not(.on) {
  border-color: var(--warn);
}

.weight {
  margin-top: 2px;
  font-size: 0.65rem;
  color: var(--muted);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-2) 0 0;
  font-size: 0.8rem;
}

.chip {
  padding: 0 var(--space-2);
  border: 2px solid var(--border);
  border-radius: var(--radius);
}

.chip.g-sign {
  border-color: var(--err);
}

.chip.g-exp {
  border-color: var(--warn);
}

.chip.g-man {
  border-color: var(--accent);
}

.note {
  min-height: 1.5em;
  margin: var(--space-3) 0 0;
  font-size: 0.9rem;
}

.note.warn {
  color: var(--warn);
}

.note.ok {
  color: var(--ok);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);
  margin: var(--space-3) 0 0;
}

.stats dt {
  font-size: 0.8rem;
  color: var(--muted);
}

.stats dd {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 1.5rem;
  font-weight: 700;
}

.stats dd.small {
  font-size: 1rem;
}

.calc {
  margin: var(--space-3) 0 0;
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

.stored {
  font-family: var(--font-mono);
}

.hint {
  margin: var(--space-2) 0 0;
  font-size: 0.85rem;
}

@media (prefers-reduced-motion: reduce) {
  .bit {
    transition: none;
  }
}
</style>
