<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getTrack } from '@/content/trilhas'
import { allLessons } from '@/lib/content'
import { buildSearchIndex, searchEntries, type SearchResult } from '@/lib/search'

const router = useRouter()
const index = buildSearchIndex(allLessons())

const query = ref('')
const open = ref(false)
const active = ref(0)
const input = ref<HTMLInputElement | null>(null)

const results = computed<SearchResult[]>(() => searchEntries(index, query.value))
const showList = computed(() => open.value && query.value.trim() !== '')

watch(results, () => {
  active.value = 0
})

function optionId(i: number): string {
  return `search-option-${i}`
}

function trackTitle(trackId: string): string {
  return getTrack(trackId)?.title ?? trackId
}

function close(): void {
  open.value = false
}

function choose(result: SearchResult): void {
  const { entry } = result
  void router.push({
    name: 'lesson',
    params: { trackId: entry.trackId, slug: entry.slug },
    query: entry.sectionId ? { secao: entry.sectionId } : {},
  })
  query.value = ''
  close()
  input.value?.blur()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    if (query.value === '') input.value?.blur()
    query.value = ''
    close()
    return
  }
  if (!showList.value || results.value.length === 0) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = (active.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = (active.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter') {
    event.preventDefault()
    choose(results.value[active.value])
  }
}

// Atalho "/" foca a busca, exceto quando a pessoa já está digitando em algum campo.
function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
    return
  }
  event.preventDefault()
  input.value?.focus()
}

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <div class="search" role="search">
    <label class="sr-only" for="search-input">Buscar lições e seções</label>
    <input
      id="search-input"
      ref="input"
      v-model="query"
      type="search"
      class="search-input"
      placeholder="Buscar…  ( / )"
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      aria-controls="search-listbox"
      :aria-expanded="showList"
      :aria-activedescendant="showList && results.length > 0 ? optionId(active) : undefined"
      @focus="open = true"
      @blur="close"
      @input="open = true"
      @keydown="onKeydown"
    />

    <ul v-show="showList" id="search-listbox" class="results" role="listbox" aria-label="Resultados da busca">
      <li
        v-for="(result, i) in results"
        :id="optionId(i)"
        :key="`${result.entry.lessonId}-${result.entry.sectionId ?? 'lesson'}`"
        class="result"
        :class="{ active: i === active }"
        role="option"
        :aria-selected="i === active"
        @mousedown.prevent
        @click="choose(result)"
        @mousemove="active = i"
      >
        <span class="result-title">{{ result.entry.text }}</span>
        <span class="result-meta muted">
          {{ trackTitle(result.entry.trackId) }}
          <template v-if="result.entry.kind === 'section'"> › {{ result.entry.lessonTitle }}</template>
          <span class="kind">{{ result.entry.kind === 'section' ? 'seção' : 'lição' }}</span>
        </span>
      </li>
      <li v-if="results.length === 0" class="empty muted" role="option" aria-selected="false">
        Nada encontrado para “{{ query }}”.
      </li>
    </ul>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  flex: 1;
  max-width: 440px;
  min-width: 0;
}

.search-input {
  width: 100%;
  height: 40px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.results {
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  right: 0;
  z-index: 40;
  max-height: 60vh;
  margin: 0;
  padding: var(--space-1);
  overflow-y: auto;
  list-style: none;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.result {
  display: flex;
  flex-direction: column;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  cursor: pointer;
}

.result.active {
  background: var(--accent-soft);
}

.result-title {
  font-weight: 600;
}

.result-meta {
  display: flex;
  gap: var(--space-2);
  font-size: 0.8rem;
}

.kind {
  margin-left: auto;
  padding: 0 var(--space-2);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.7rem;
}

.empty {
  padding: var(--space-2) var(--space-3);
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
