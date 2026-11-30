<script setup lang="ts">
defineProps<{ message: string }>()
</script>

<template>
  <div class="missing-embed" role="alert">
    <strong>Aviso:</strong> {{ message }}
  </div>
</template>

<style scoped>
.missing-embed {
  margin: var(--space-4) 0;
  padding: var(--space-3) var(--space-4);
  border: 1px dashed var(--warn);
  border-radius: var(--radius);
  color: var(--warn);
  background: var(--surface-2);
}
</style>
