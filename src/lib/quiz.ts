import type { QuizSpec } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Remove acentos, caixa e espaços repetidos para comparar respostas curtas. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

export function isShortCorrect(accept: readonly string[], input: string): boolean {
  const answer = normalizeAnswer(input)
  return answer !== '' && accept.some((option) => normalizeAnswer(option) === answer)
}

function textList(value: unknown, field: string): string[] {
  // YAML lê `11` como número; aceitamos números e textos.
  if (!Array.isArray(value) || value.length === 0) throw new Error(`"${field}" deve ser uma lista não vazia`)
  return value.map((item) => {
    if (typeof item === 'string' || typeof item === 'number') return String(item)
    throw new Error(`"${field}" deve conter apenas textos ou números`)
  })
}

/** Valida o bloco `quiz` lido do YAML. Lança erro com mensagem em português. */
export function validateQuiz(data: unknown): QuizSpec {
  if (!isRecord(data)) throw new Error('o bloco deve ser um mapa de chave: valor')

  const { type, question, explanation } = data
  if (typeof question !== 'string' || question.trim() === '') throw new Error('"question" obrigatório (texto)')
  if (typeof explanation !== 'string' || explanation.trim() === '') throw new Error('"explanation" obrigatório (texto)')

  switch (type) {
    case 'choice': {
      const options = textList(data.options, 'options')
      if (options.length < 2) throw new Error('"options" precisa de ao menos 2 itens')
      const answer = data.answer
      if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= options.length) {
        throw new Error(`"answer" deve ser o índice (0 a ${options.length - 1}) da opção correta`)
      }
      return { type, question, options, answer, explanation }
    }
    case 'boolean': {
      if (typeof data.answer !== 'boolean') throw new Error('"answer" deve ser true ou false')
      return { type, question, answer: data.answer, explanation }
    }
    case 'short':
      return { type, question, accept: textList(data.accept, 'accept'), explanation }
    default:
      throw new Error('"type" deve ser choice, boolean ou short')
  }
}
