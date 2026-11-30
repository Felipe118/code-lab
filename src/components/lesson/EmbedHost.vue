<script setup lang="ts">
import { computed, onErrorCaptured, ref, watch } from 'vue'
import { embeds } from '@/embeds/registry'
import MissingEmbed from './MissingEmbed.vue'

const props = defineProps<{ name: string; props: Record<string, unknown> }>()

const failure = ref<string | null>(null)
const component = computed(() => embeds[props.name])

const problem = computed<string | null>(() => {
  if (failure.value) return `O componente "${props.name}" falhou ao renderizar: ${failure.value}`
  if (!component.value) return `Componente "${props.name}" não está registrado em src/embeds/registry.ts.`
  return null
})

watch(
  () => props.name,
  () => {
    failure.value = null
  },
)

// Um embed com erro não derruba o resto da lição.
onErrorCaptured((error) => {
  failure.value = error instanceof Error ? error.message : String(error)
  return false
})
</script>

<template>
  <MissingEmbed v-if="problem" :message="problem" />
  <component :is="component" v-else v-bind="props.props" />
</template>
