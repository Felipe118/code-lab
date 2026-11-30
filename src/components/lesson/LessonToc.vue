<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type { Heading } from '@/lib/types'

const props = defineProps<{ headings: Heading[] }>()

const activeId = ref<string | null>(null)
let observer: IntersectionObserver | null = null

function observe(): void {
  observer?.disconnect()
  observer = null
  if (typeof IntersectionObserver === 'undefined') return

  const visible = new Set<string>()
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id)
        else visible.delete(entry.target.id)
      }
      // Entre os visíveis, vale o primeiro na ordem do documento.
      const first = props.headings.find((heading) => visible.has(heading.id))
      if (first) activeId.value = first.id
    },
    { rootMargin: '-72px 0px -65% 0px' },
  )
  for (const heading of props.headings) {
    const element = document.getElementById(heading.id)
    if (element) observer.observe(element)
  }
}

watch(() => props.headings, observe, { immediate: true, flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())

function goTo(id: string): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  activeId.value = id
}
</script>

<template>
  <nav v-if="headings.length > 0" class="toc" aria-label="Nesta lição">
    <p class="toc-title">Nesta lição</p>
    <ul>
      <li v-for="heading in headings" :key="heading.id" :class="`depth-${heading.depth}`">
        <button
          type="button"
          class="toc-link"
          :class="{ active: activeId === heading.id }"
          :aria-current="activeId === heading.id ? 'location' : undefined"
          @click="goTo(heading.id)"
        >
          {{ heading.text }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.toc {
  position: sticky;
  top: calc(var(--header-h) + var(--space-5));
  max-height: calc(100vh - var(--header-h) - var(--space-6));
  overflow-y: auto;
  font-size: 0.875rem;
}

.toc-title {
  margin: 0 0 var(--space-2);
  font-weight: 600;
  color: var(--muted);
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
  border-left: 1px solid var(--border);
}

.depth-3 {
  padding-left: var(--space-3);
}

.toc-link {
  display: block;
  width: 100%;
  padding: var(--space-1) var(--space-3);
  border: 0;
  border-left: 2px solid transparent;
  margin-left: -1px;
  background: none;
  color: var(--muted);
  text-align: left;
  cursor: pointer;
}

.toc-link:hover {
  color: var(--text);
}

.toc-link.active {
  color: var(--accent);
  border-left-color: var(--accent);
  font-weight: 600;
}
</style>
