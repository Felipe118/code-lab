<script lang="ts">
let sequence = 0
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { DEFAULT_TIMEOUT_MS, runCode, type RunResult } from '@/lib/runner/runCode'

const props = withDefaults(
  defineProps<{
    initialCode: string
    /** Entrada em JSON (ex.: `[3, 1, 2]` ou `10`). Vazio = sem entrada. */
    initialInput?: string
    title?: string
    timeoutMs?: number
  }>(),
  { initialInput: '', title: 'Laboratório', timeoutMs: DEFAULT_TIMEOUT_MS },
)

const uid = `codelab-${++sequence}`

const code = ref(props.initialCode)
const inputText = ref(props.initialInput)
const running = ref(false)
const result = ref<RunResult | null>(null)
const inputError = ref<string | null>(null)

const isPristine = computed(() => code.value === props.initialCode && inputText.value === props.initialInput)

const formattedValue = computed(() => {
  if (!result.value?.ok) return ''
  const { value } = result.value
  if (value === undefined) return 'undefined'
  try {
    return JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    return String(value)
  }
})

function parseInput(): { ok: true; value: unknown } | { ok: false } {
  inputError.value = null
  const text = inputText.value.trim()
  if (text === '') return { ok: true, value: undefined }
  try {
    return { ok: true, value: JSON.parse(text) as unknown }
  } catch {
    inputError.value = 'A entrada precisa ser um JSON válido (ex.: 10, "texto" ou [3, 1, 2]).'
    return { ok: false }
  }
}

async function run(): Promise<void> {
  const parsed = parseInput()
  if (!parsed.ok || running.value) return

  running.value = true
  result.value = null
  try {
    result.value = await runCode(code.value, parsed.value, props.timeoutMs)
  } finally {
    running.value = false
  }
}

function restore(): void {
  code.value = props.initialCode
  inputText.value = props.initialInput
  result.value = null
  inputError.value = null
}
</script>

<template>
  <section class="codelab" :aria-labelledby="`${uid}-title`">
    <h4 :id="`${uid}-title`" class="title">{{ title }}</h4>

    <label :for="`${uid}-code`" class="label">Código (JavaScript, corpo de função)</label>
    <textarea
      :id="`${uid}-code`"
      v-model="code"
      class="editor"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      rows="10"
    />

    <div class="input-row">
      <label :for="`${uid}-input`" class="label">Entrada (<code>input</code>, em JSON)</label>
      <input :id="`${uid}-input`" v-model="inputText" class="input" type="text" spellcheck="false" @keydown.enter="run" />
    </div>
    <p v-if="inputError" class="error" role="alert">{{ inputError }}</p>

    <div class="actions">
      <button type="button" class="btn btn-primary" :disabled="running" @click="run">
        {{ running ? 'Executando…' : 'Executar' }}
      </button>
      <button type="button" class="btn" :disabled="isPristine && !result" @click="restore">Restaurar</button>
      <small class="muted">Limite de {{ timeoutMs }} ms. Use <code>op()</code> para contar operações.</small>
    </div>

    <div class="output" role="status" aria-live="polite">
      <template v-if="result">
        <p v-if="!result.ok" class="error"><strong>Erro:</strong> {{ result.error }}</p>
        <template v-else>
          <p class="meta muted">
            {{ result.ms.toFixed(2) }} ms · {{ result.ops }} {{ result.ops === 1 ? 'operação contada' : 'operações contadas' }}
          </p>
          <p class="out-label">Retorno</p>
          <pre class="out-pre">{{ formattedValue }}</pre>
          <template v-if="result.logs.length > 0">
            <p class="out-label">console.log</p>
            <pre class="out-pre">{{ result.logs.join('\n') }}</pre>
          </template>
        </template>
      </template>
      <p v-else class="muted">A saída aparece aqui.</p>
    </div>
  </section>
</template>

<style scoped>
.codelab {
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.title {
  margin: 0 0 var(--space-3);
}

.label {
  display: block;
  margin-bottom: var(--space-1);
  font-size: 0.85rem;
  color: var(--muted);
}

.editor,
.input {
  width: 100%;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--code-bg);
  color: var(--text);
  font-family: var(--font-mono);
  font-size: 0.875rem;
}

.editor {
  resize: vertical;
  line-height: 1.5;
}

.input-row {
  margin-top: var(--space-3);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.output {
  margin-top: var(--space-4);
  padding: var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius);
}

.output p {
  margin: 0 0 var(--space-2);
}

.meta {
  font-size: 0.85rem;
}

.out-label {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.out-pre {
  margin: 0 0 var(--space-2);
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.875rem;
  white-space: pre-wrap;
}

.error {
  color: var(--err);
}
</style>
