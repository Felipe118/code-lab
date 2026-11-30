<script lang="ts">
// Contador compartilhado entre instâncias: o Mermaid exige ids únicos por renderização.
let sequence = 0
</script>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useTheme } from '@/composables/useTheme'

const props = defineProps<{ source: string }>()

const { effective } = useTheme()
const svg = ref('')
const error = ref<string | null>(null)
let latest = 0

async function render(): Promise<void> {
  const current = ++latest
  const id = `mermaid-${++sequence}`
  try {
    const mermaid = (await import('mermaid')).default
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: effective.value === 'dark' ? 'dark' : 'default',
    })
    const result = await mermaid.render(id, props.source)
    if (current !== latest) return
    svg.value = result.svg
    error.value = null
  } catch (cause) {
    if (current !== latest) return
    svg.value = ''
    error.value = cause instanceof Error ? cause.message : String(cause)
    // O Mermaid deixa um elemento de erro solto no body quando falha.
    document.getElementById(`d${id}`)?.remove()
  }
}

watch([() => props.source, effective], render, { immediate: true })
</script>

<template>
  <figure class="mermaid-block">
    <!-- O SVG vem do Mermaid com securityLevel "strict", a partir de Markdown do próprio autor. -->
    <div v-if="svg" class="diagram" role="img" aria-label="Diagrama" v-html="svg" />
    <div v-else-if="error" class="diagram-error" role="alert">
      <p><strong>Diagrama inválido:</strong> {{ error }}</p>
      <pre>{{ source }}</pre>
    </div>
    <p v-else class="muted">Carregando diagrama…</p>
  </figure>
</template>

<style scoped>
.mermaid-block {
  margin: var(--space-5) 0;
  padding: var(--space-4);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow-x: auto;
}

.diagram {
  display: flex;
  justify-content: center;
}

.diagram-error {
  color: var(--err);
}

.diagram-error pre {
  overflow-x: auto;
  color: var(--text);
}
</style>
