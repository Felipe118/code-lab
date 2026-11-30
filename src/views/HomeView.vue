<script setup lang="ts">
import { computed } from 'vue'
import BackupPanel from '@/components/BackupPanel.vue'
import { tracks } from '@/content/trilhas'
import { getEntryById, lessonsOf } from '@/lib/content'
import { useProgress } from '@/composables/useProgress'

const progress = useProgress()

const cards = computed(() =>
  tracks.map((track) => {
    const ids = lessonsOf(track.id).map((lesson) => lesson.id)
    const done = progress.countCompleted(ids)
    return { track, total: ids.length, done, percent: ids.length === 0 ? 0 : Math.round((done / ids.length) * 100) }
  }),
)

const resume = computed(() => (progress.state.lastLesson ? getEntryById(progress.state.lastLesson) : undefined))
</script>

<template>
  <div class="page">
    <header class="hero">
      <h1>CoreLab</h1>
      <p class="muted">Seu livro técnico interativo de fundamentos de programação e computação.</p>
    </header>

    <RouterLink
      v-if="resume"
      class="resume"
      :to="{ name: 'lesson', params: { trackId: resume.trackId, slug: resume.slug } }"
    >
      <small class="muted">Continuar de onde parou</small>
      <strong>{{ resume.meta.title }}</strong>
    </RouterLink>

    <h2>Trilhas</h2>
    <ul class="grid">
      <li v-for="card in cards" :key="card.track.id">
        <RouterLink class="card" :to="{ name: 'track', params: { trackId: card.track.id } }">
          <span class="icon" aria-hidden="true">{{ card.track.icon }}</span>
          <h3>{{ card.track.title }}</h3>
          <p class="muted">{{ card.track.description }}</p>
          <div
            class="bar"
            role="progressbar"
            :aria-valuenow="card.percent"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-label="`Progresso em ${card.track.title}`"
          >
            <div class="fill" :style="{ width: `${card.percent}%` }" />
          </div>
          <small class="muted">
            {{ card.total === 0 ? 'Conteúdo em preparação' : `${card.done} de ${card.total} lições` }}
          </small>
        </RouterLink>
      </li>
    </ul>

    <BackupPanel />
  </div>
</template>

<style scoped>
.hero h1 {
  margin-bottom: var(--space-1);
  font-size: 2.25rem;
}

.resume {
  display: flex;
  flex-direction: column;
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-5);
  background: var(--accent-soft);
  border: 1px solid var(--accent);
  border-radius: var(--radius-lg);
  color: var(--text);
  text-decoration: none;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  color: var(--text);
  text-decoration: none;
  box-shadow: var(--shadow);
}

.card:hover {
  border-color: var(--accent);
}

.card h3 {
  margin: var(--space-2) 0 var(--space-1);
}

.card p {
  flex: 1;
  margin: 0 0 var(--space-3);
  font-size: 0.9rem;
}

.icon {
  font-size: 1.75rem;
}

.bar {
  height: 6px;
  margin-bottom: var(--space-2);
  background: var(--surface-2);
  border-radius: 999px;
  overflow: hidden;
}

.fill {
  height: 100%;
  background: var(--ok);
  transition: width 0.3s;
}
</style>
