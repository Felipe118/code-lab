<script setup lang="ts">
import type { Lesson } from '@/lib/types'
import QuizCard from '@/components/exercises/QuizCard.vue'
import EmbedHost from './EmbedHost.vue'
import MermaidBlock from './MermaidBlock.vue'
import MissingEmbed from './MissingEmbed.vue'

defineProps<{ lesson: Lesson }>()

const COPY_LABEL = 'Copiar'

// Delegação de eventos: os blocos de código chegam como HTML pronto (v-html).
async function onClick(event: MouseEvent): Promise<void> {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLButtonElement>('button[data-copy]')
  if (!button) return

  const code = button.parentElement?.querySelector('pre')?.textContent ?? ''
  try {
    await navigator.clipboard.writeText(code)
    button.textContent = 'Copiado'
  } catch {
    button.textContent = 'Falhou'
  }
  window.setTimeout(() => {
    button.textContent = COPY_LABEL
  }, 1500)
}
</script>

<template>
  <div class="lesson-body" @click="onClick">
    <template v-for="(segment, i) in lesson.segments" :key="`${lesson.id}-${i}`">
      <!-- Conteúdo do próprio autor; markdown-it roda com html:false, então HTML cru não passa. -->
      <div v-if="segment.kind === 'html'" class="prose" v-html="segment.html" />
      <MermaidBlock v-else-if="segment.kind === 'mermaid'" :source="segment.source" />
      <EmbedHost v-else-if="segment.kind === 'embed'" :name="segment.name" :props="segment.props" />
      <QuizCard v-else-if="segment.kind === 'quiz'" :id="segment.id" :spec="segment.spec" />
      <MissingEmbed v-else :message="segment.message" />
    </template>
  </div>
</template>
