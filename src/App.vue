<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import Sidebar from './components/layout/Sidebar.vue'

const route = useRoute()
const sidebarOpen = ref(false)
const main = ref<HTMLElement | null>(null)

function skipToContent(): void {
  main.value?.focus()
}

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  },
)
</script>

<template>
  <a class="skip-link" href="#conteudo" @click.prevent="skipToContent">Pular para o conteúdo</a>
  <AppHeader :sidebar-open="sidebarOpen" @toggle-sidebar="sidebarOpen = !sidebarOpen" />
  <div class="app-body">
    <Sidebar :open="sidebarOpen" @close="sidebarOpen = false" />
    <main id="conteudo" ref="main" class="app-main" tabindex="-1">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.skip-link {
  position: absolute;
  left: var(--space-2);
  top: -100px;
  z-index: 100;
  padding: var(--space-2) var(--space-3);
  background: var(--accent);
  color: var(--accent-contrast);
  border-radius: var(--radius);
}

.skip-link:focus {
  top: var(--space-2);
}

.app-body {
  display: flex;
  align-items: flex-start;
}

.app-main {
  flex: 1;
  min-width: 0;
  outline: none;
}
</style>
