<script setup lang="ts">
import type { LessonEntry } from '@/lib/content'

defineProps<{ prev?: LessonEntry; next?: LessonEntry }>()
</script>

<template>
  <nav class="lesson-nav" aria-label="Navegação entre lições">
    <RouterLink
      v-if="prev"
      class="nav-card"
      :to="{ name: 'lesson', params: { trackId: prev.trackId, slug: prev.slug } }"
    >
      <small class="muted">← Anterior</small>
      <span>{{ prev.meta.title }}</span>
    </RouterLink>
    <span v-else />
    <RouterLink
      v-if="next"
      class="nav-card next"
      :to="{ name: 'lesson', params: { trackId: next.trackId, slug: next.slug } }"
    >
      <small class="muted">Próxima →</small>
      <span>{{ next.meta.title }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.lesson-nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-4);
  max-width: 72ch;
  margin-top: var(--space-6);
}

.nav-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  font-weight: 600;
}

.nav-card:hover {
  border-color: var(--accent);
}

.next {
  grid-column: 2;
  text-align: right;
}
</style>
