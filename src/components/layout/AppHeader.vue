<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'
import SearchBox from './SearchBox.vue'

defineProps<{ sidebarOpen: boolean }>()
const emit = defineEmits<{ 'toggle-sidebar': [] }>()

const { effective, toggle } = useTheme()
</script>

<template>
  <header class="app-header">
    <button
      type="button"
      class="icon-btn menu-btn"
      aria-label="Abrir menu de trilhas"
      :aria-expanded="sidebarOpen"
      aria-controls="sidebar"
      @click="emit('toggle-sidebar')"
    >
      ☰
    </button>
    <RouterLink to="/" class="logo">Core<span>Lab</span></RouterLink>
    <SearchBox />
    <span class="spacer" />
    <button
      type="button"
      class="icon-btn"
      :aria-label="effective === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'"
      @click="toggle"
    >
      {{ effective === 'dark' ? '☀️' : '🌙' }}
    </button>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--header-h);
  padding: 0 var(--space-4);
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.logo {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
}

.logo span {
  color: var(--accent);
}

.spacer {
  flex: 1;
}

.icon-btn {
  width: 40px;
  height: 40px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  cursor: pointer;
  font-size: 1.1rem;
}

.icon-btn:hover {
  background: var(--surface-2);
}

.menu-btn {
  display: none;
}

@media (max-width: 899px) {
  .menu-btn {
    display: inline-block;
  }
}
</style>
