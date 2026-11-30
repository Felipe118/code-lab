<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { tracks } from '@/content/trilhas'
import { lessonsOf } from '@/lib/content'
import { useProgress } from '@/composables/useProgress'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()
const progress = useProgress()

const currentTrackId = computed(() => (typeof route.params.trackId === 'string' ? route.params.trackId : null))
const currentSlug = computed(() => (typeof route.params.slug === 'string' ? route.params.slug : null))

const items = computed(() =>
  tracks.map((track) => ({
    track,
    lessons: lessonsOf(track.id),
  })),
)
</script>

<template>
  <div v-if="open" class="backdrop" @click="emit('close')" />
  <nav id="sidebar" class="sidebar" :class="{ open }" aria-label="Trilhas de estudo">
    <ul class="tracks">
      <li v-for="item in items" :key="item.track.id">
        <RouterLink
          :to="{ name: 'track', params: { trackId: item.track.id } }"
          class="track-link"
          :class="{ active: currentTrackId === item.track.id }"
        >
          <span aria-hidden="true">{{ item.track.icon }}</span>
          <span class="track-title">{{ item.track.title }}</span>
          <span class="count muted">{{ progress.countCompleted(item.lessons.map((l) => l.id)) }}/{{ item.lessons.length }}</span>
        </RouterLink>
        <ul v-if="currentTrackId === item.track.id && item.lessons.length > 0" class="lessons">
          <li v-for="lesson in item.lessons" :key="lesson.id">
            <RouterLink
              :to="{ name: 'lesson', params: { trackId: lesson.trackId, slug: lesson.slug } }"
              class="lesson-link"
              :class="{ active: currentSlug === lesson.slug }"
            >
              <span class="check" aria-hidden="true">{{ progress.isCompleted(lesson.id) ? '✓' : '○' }}</span>
              <span class="sr-only">{{ progress.isCompleted(lesson.id) ? 'Concluída: ' : 'Pendente: ' }}</span>
              {{ lesson.meta.title }}
            </RouterLink>
          </li>
        </ul>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: var(--header-h);
  flex: 0 0 var(--sidebar-w);
  width: var(--sidebar-w);
  height: calc(100vh - var(--header-h));
  overflow-y: auto;
  padding: var(--space-3);
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.tracks,
.lessons {
  margin: 0;
  padding: 0;
  list-style: none;
}

.track-link,
.lesson-link {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  color: var(--text);
  text-decoration: none;
}

.track-link:hover,
.lesson-link:hover {
  background: var(--surface-2);
}

.track-link.active {
  font-weight: 600;
  background: var(--accent-soft);
}

.track-title {
  flex: 1;
}

.count {
  font-size: 0.8rem;
}

.lessons {
  margin: var(--space-1) 0 var(--space-2) var(--space-5);
  border-left: 1px solid var(--border);
}

.lesson-link {
  font-size: 0.9rem;
  align-items: flex-start;
}

.lesson-link.active {
  color: var(--accent);
  font-weight: 600;
}

.check {
  width: 1em;
  color: var(--ok);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.backdrop {
  display: none;
}

@media (max-width: 899px) {
  .sidebar {
    position: fixed;
    top: var(--header-h);
    left: 0;
    z-index: 25;
    height: calc(100vh - var(--header-h));
    transform: translateX(-100%);
    transition: transform 0.2s ease;
  }

  .sidebar.open {
    transform: translateX(0);
    box-shadow: var(--shadow);
  }

  .backdrop {
    display: block;
    position: fixed;
    inset: var(--header-h) 0 0 0;
    z-index: 20;
    background: rgb(0 0 0 / 40%);
  }
}
</style>
