<script setup lang="ts">
import { computed, ref } from 'vue'
import { useProgress } from '@/composables/useProgress'
import { isShortCorrect } from '@/lib/quiz'
import type { QuizSpec } from '@/lib/types'

const props = defineProps<{ id: string; spec: QuizSpec }>()

const progress = useProgress()

const answered = ref(false)
const correct = ref(false)
const chosen = ref<number | null>(null)
const typed = ref('')

const options = computed<string[]>(() => {
  if (props.spec.type === 'choice') return props.spec.options
  if (props.spec.type === 'boolean') return ['Verdadeiro', 'Falso']
  return []
})

const answerIndex = computed(() => {
  if (props.spec.type === 'choice') return props.spec.answer
  if (props.spec.type === 'boolean') return props.spec.answer ? 0 : 1
  return -1
})

const expected = computed(() => (props.spec.type === 'short' ? props.spec.accept[0] : null))
const history = computed(() => progress.state.quiz[props.id])

function finish(isCorrect: boolean): void {
  answered.value = true
  correct.value = isCorrect
  progress.recordQuiz(props.id, isCorrect)
}

function choose(index: number): void {
  if (answered.value) return
  chosen.value = index
  finish(index === answerIndex.value)
}

function submitShort(): void {
  if (answered.value || props.spec.type !== 'short' || typed.value.trim() === '') return
  finish(isShortCorrect(props.spec.accept, typed.value))
}

function retry(): void {
  answered.value = false
  correct.value = false
  chosen.value = null
  typed.value = ''
}
</script>

<template>
  <section class="quiz" aria-label="Exercício">
    <p class="quiz-label">Exercício</p>
    <p class="question">{{ spec.question }}</p>

    <ul v-if="options.length > 0" class="options">
      <li v-for="(option, i) in options" :key="i">
        <button
          type="button"
          class="option"
          :class="{ right: answered && i === answerIndex, wrong: answered && chosen === i && i !== answerIndex }"
          :disabled="answered"
          @click="choose(i)"
        >
          <span class="mark" aria-hidden="true">{{ answered && i === answerIndex ? '✓' : answered && chosen === i ? '✗' : '' }}</span>
          {{ option }}
        </button>
      </li>
    </ul>

    <form v-else class="short" @submit.prevent="submitShort">
      <input v-model="typed" type="text" class="answer-input" aria-label="Sua resposta" autocomplete="off" :disabled="answered" />
      <button type="submit" class="btn btn-primary" :disabled="answered || typed.trim() === ''">Verificar</button>
    </form>

    <div v-if="answered" class="feedback" :class="correct ? 'ok' : 'err'" role="status">
      <strong>{{ correct ? 'Correto!' : 'Não foi dessa vez.' }}</strong>
      <span v-if="!correct && expected"> Resposta esperada: {{ expected }}.</span>
      {{ spec.explanation }}
    </div>

    <div class="footer">
      <button v-if="answered" type="button" class="btn" @click="retry">Tentar de novo</button>
      <small v-if="history" class="muted">
        {{ history.attempts }} {{ history.attempts === 1 ? 'tentativa' : 'tentativas' }} · última: {{ history.correct ? 'acertou' : 'errou' }}
      </small>
    </div>
  </section>
</template>

<style scoped>
.quiz {
  max-width: 72ch;
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius);
}

.quiz-label {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--accent);
}

.question {
  margin: var(--space-2) 0 var(--space-3);
  font-weight: 600;
}

.options {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.option {
  display: flex;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  text-align: left;
  cursor: pointer;
}

.option:hover:not(:disabled) {
  border-color: var(--accent);
}

.option:disabled {
  cursor: default;
  color: var(--text);
}

.option.right {
  border-color: var(--ok);
  background: var(--surface-2);
}

.option.wrong {
  border-color: var(--err);
  background: var(--surface-2);
}

.mark {
  width: 1em;
  font-weight: 700;
}

.option.right .mark {
  color: var(--ok);
}

.option.wrong .mark {
  color: var(--err);
}

.short {
  display: flex;
  gap: var(--space-2);
}

.answer-input {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.feedback {
  margin-top: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  background: var(--surface-2);
}

.feedback.ok strong {
  color: var(--ok);
}

.feedback.err strong {
  color: var(--err);
}

.footer {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.footer:empty {
  display: none;
}
</style>
