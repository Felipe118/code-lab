<script setup lang="ts">
import { LEVEL_LABELS, type Level } from '@/lib/types'

defineProps<{ level: Level }>()
</script>

<template>
  <span class="level-badge" :class="`level-${level}`">{{ LEVEL_LABELS[level] }}</span>
</template>

<style scoped>
.level-badge {
  display: inline-block;
  padding: 1px var(--space-2);
  border: 1px solid currentcolor;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.level-fundamental {
  color: var(--level-fundamental);
}

.level-intermediario {
  color: var(--level-intermediario);
}

.level-avancado {
  color: var(--level-avancado);
}
</style>
