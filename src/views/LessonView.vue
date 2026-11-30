<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import LessonNav from '@/components/lesson/LessonNav.vue'
import LessonRenderer from '@/components/lesson/LessonRenderer.vue'
import LessonToc from '@/components/lesson/LessonToc.vue'
import LevelBadge from '@/components/lesson/LevelBadge.vue'
import { getEntry, loadLesson, neighbors } from '@/lib/content'
import type { Lesson } from '@/lib/types'
import { useProgress } from '@/composables/useProgress'
import NotFoundView from './NotFoundView.vue'

const route = useRoute()
const progress = useProgress()

const entry = computed(() => getEntry(String(route.params.trackId), String(route.params.slug)))
const near = computed(() => (entry.value ? neighbors(entry.value) : {}))
const lesson = shallowRef<Lesson | null>(null)
const loadError = ref<string | null>(null)
const completed = computed(() => (entry.value ? progress.isCompleted(entry.value.id) : false))

watch(
  entry,
  async (current) => {
    lesson.value = null
    loadError.value = null
    if (!current) return

    progress.setLastLesson(current.id)
    try {
      const loaded = await loadLesson(current)
      if (entry.value === current) {
        lesson.value = loaded
        await nextTick()
        scrollToSection()
      }
    } catch (error) {
      if (entry.value === current) loadError.value = error instanceof Error ? error.message : String(error)
    }
  },
  { immediate: true },
)

// Vindo da busca, a URL traz ?secao=<id do título>: rola até ele depois de renderizar.
function scrollToSection(): void {
  const id = route.query.secao
  if (typeof id !== 'string' || id === '') return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
}

watch(
  () => route.query.secao,
  () => {
    if (lesson.value) scrollToSection()
  },
)

function toggleCompleted(): void {
  if (entry.value) progress.setCompleted(entry.value.id, !completed.value)
}
</script>

<template>
  <div v-if="entry" class="lesson-layout">
    <article class="lesson">
      <RouterLink :to="{ name: 'track', params: { trackId: entry.trackId } }" class="muted back">
        ← Voltar para a trilha
      </RouterLink>
      <header class="lesson-header">
        <h1>{{ entry.meta.title }}</h1>
        <p class="muted summary">{{ entry.meta.summary }}</p>
        <div class="meta">
          <LevelBadge :level="entry.meta.level" />
          <span v-for="tag in entry.meta.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>
      </header>

      <p v-if="loadError" class="error" role="alert">Não foi possível renderizar a lição: {{ loadError }}</p>
      <p v-else-if="!lesson" class="muted" role="status">Carregando lição…</p>
      <template v-else>
        <LessonRenderer :lesson="lesson" />
        <div class="complete">
          <button type="button" class="btn" :class="{ 'btn-primary': !completed }" :aria-pressed="completed" @click="toggleCompleted">
            {{ completed ? '✓ Lição concluída (desmarcar)' : 'Marcar como concluída' }}
          </button>
        </div>
        <LessonNav :prev="near.prev" :next="near.next" />
      </template>
    </article>

    <aside v-if="lesson" class="toc-column">
      <LessonToc :headings="lesson.headings" />
    </aside>
  </div>
  <NotFoundView
    v-else
    message="Essa lição não existe."
    :back-to="{ name: 'track', params: { trackId: String(route.params.trackId) } }"
    back-label="Voltar para a trilha"
  />
</template>

<style scoped>
.lesson-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5) var(--space-7);
}

.toc-column {
  display: none;
}

@media (min-width: 1200px) {
  .lesson-layout {
    grid-template-columns: minmax(0, 1fr) 220px;
  }

  .toc-column {
    display: block;
  }
}

.back {
  font-size: 0.9rem;
  text-decoration: none;
}

.lesson-header h1 {
  margin-bottom: var(--space-2);
  font-size: 2rem;
}

.summary {
  margin: 0 0 var(--space-3);
  max-width: 72ch;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.tag {
  padding: 1px var(--space-2);
  background: var(--surface-2);
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.75rem;
}

.complete {
  margin-top: var(--space-6);
}

.error {
  color: var(--err);
}
</style>
