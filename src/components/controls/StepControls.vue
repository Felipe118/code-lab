<script setup lang="ts">
defineProps<{
  index: number
  total: number
  playing: boolean
  canAutoplay: boolean
  atEnd: boolean
}>()

const speed = defineModel<number>('speed', { required: true })

const emit = defineEmits<{
  play: []
  pause: []
  next: []
  prev: []
  reset: []
}>()
</script>

<template>
  <div class="step-controls" role="group" aria-label="Controles da visualização">
    <button type="button" class="btn" @click="emit('reset')">Reiniciar</button>
    <button type="button" class="btn" :disabled="index === 0" @click="emit('prev')">← Anterior</button>
    <template v-if="canAutoplay">
      <button v-if="playing" type="button" class="btn btn-primary" @click="emit('pause')">Pausar</button>
      <button v-else type="button" class="btn btn-primary" @click="emit('play')">
        {{ atEnd ? 'Repetir' : 'Reproduzir' }}
      </button>
    </template>
    <button type="button" class="btn" :disabled="atEnd" @click="emit('next')">Próximo →</button>

    <label v-if="canAutoplay" class="speed">
      Velocidade
      <select v-model.number="speed">
        <option :value="0.5">0,5 passo/s</option>
        <option :value="1">1 passo/s</option>
        <option :value="2">2 passos/s</option>
        <option :value="4">4 passos/s</option>
      </select>
    </label>

    <span class="counter muted">Passo {{ index + 1 }} de {{ total }}</span>
  </div>
</template>

<style scoped>
.step-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.speed {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.875rem;
}

.speed select {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
}

.counter {
  margin-left: auto;
  font-size: 0.875rem;
}
</style>
