<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import LevelBadge from '@/components/lesson/LevelBadge.vue'
import { getTrack } from '@/content/trilhas'
import { lessonsOf } from '@/lib/content'
import { useProgress } from '@/composables/useProgress'
import NotFoundView from './NotFoundView.vue'

const route = useRoute()
const progress = useProgress()

const track = computed(() => getTrack(String(route.params.trackId)))
const lessons = computed(() => (track.value ? lessonsOf(track.value.id) : []))
</script>

<template>
  <div v-if="track" class="page">
    <RouterLink to="/" class="muted back">← Todas as trilhas</RouterLink>
    <h1>
      <span aria-hidden="true">{{ track.icon }}</span> {{ track.title }}
    </h1>
    <p class="muted">{{ track.description }}</p>

    <p v-if="lessons.length === 0" class="empty">Conteúdo em preparação.</p>
    <ol v-else class="lessons">
      <li v-for="lesson in lessons" :key="lesson.id">
        <RouterLink class="lesson" :to="{ name: 'lesson', params: { trackId: lesson.trackId, slug: lesson.slug } }">
          <span class="status" :class="{ done: progress.isCompleted(lesson.id) }">
            <span aria-hidden="true">{{ progress.isCompleted(lesson.id) ? '✓' : '○' }}</span>
            <span class="sr-only">{{ progress.isCompleted(lesson.id) ? 'Concluída' : 'Pendente' }}</span>
          </span>
          <span class="info">
            <strong>{{ lesson.meta.title }}</strong>
            <span class="muted">{{ lesson.meta.summary }}</span>
          </span>
          <LevelBadge :level="lesson.meta.level" />
        </RouterLink>
      </li>
    </ol>
  </div>
  <NotFoundView v-else message="Essa trilha não existe." />
</template>

<style scoped>
.back {
  text-decoration: none;
  font-size: 0.9rem;
}

.empty {
  padding: var(--space-5);
  background: var(--surface);
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  color: var(--muted);
}

.lessons {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.lesson {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
  text-decoration: none;
}

.lesson:hover {
  border-color: var(--accent);
}

.status {
  color: var(--muted);
  font-size: 1.25rem;
}

.status.done {
  color: var(--ok);
}

.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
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
