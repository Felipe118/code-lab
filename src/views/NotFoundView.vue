<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

withDefaults(
  defineProps<{
    message?: string
    backTo?: RouteLocationRaw
    backLabel?: string
  }>(),
  {
    message: 'Página não encontrada.',
    backTo: '/',
    backLabel: 'Voltar ao início',
  },
)
</script>

<template>
  <div class="page">
    <h1>Não encontrado</h1>
    <p>{{ message }}</p>
    <RouterLink class="btn" :to="backTo">{{ backLabel }}</RouterLink>
  </div>
</template>
