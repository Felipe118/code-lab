<script setup lang="ts">
import { ref } from 'vue'
import { useProgress } from '@/composables/useProgress'

const progress = useProgress()
const message = ref<{ kind: 'ok' | 'error'; text: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function exportProgress(): void {
  const blob = new Blob([progress.exportJson()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `corelab-progresso-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
  message.value = { kind: 'ok', text: 'Arquivo de backup gerado.' }
}

async function importProgress(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const result = progress.importJson(await file.text())
  message.value = result.ok
    ? { kind: 'ok', text: 'Progresso importado com sucesso.' }
    : { kind: 'error', text: result.error }
  input.value = ''
}
</script>

<template>
  <section class="backup" aria-labelledby="backup-title">
    <h2 id="backup-title">Backup do progresso</h2>
    <p class="muted">
      O progresso fica salvo neste navegador. Exporte um arquivo JSON para guardar uma cópia ou levar para outro
      computador.
    </p>
    <p v-if="!progress.isPersistent" class="warning" role="status">
      O armazenamento local não está disponível: o progresso será perdido ao fechar a página.
    </p>
    <div class="actions">
      <button type="button" class="btn" @click="exportProgress">Exportar</button>
      <button type="button" class="btn" @click="fileInput?.click()">Importar</button>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="importProgress" />
    </div>
    <p v-if="message" class="feedback" :class="message.kind" role="status">{{ message.text }}</p>
  </section>
</template>

<style scoped>
.backup {
  margin-top: var(--space-7);
  padding: var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.backup h2 {
  margin-top: 0;
  font-size: 1.1rem;
}

.actions {
  display: flex;
  gap: var(--space-3);
}

.warning,
.feedback.error {
  color: var(--err);
}

.feedback.ok {
  color: var(--ok);
}
</style>
