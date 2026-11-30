export type Level = 'fundamental' | 'intermediario' | 'avancado'

export const LEVELS: readonly Level[] = ['fundamental', 'intermediario', 'avancado']

export const LEVEL_LABELS: Record<Level, string> = {
  fundamental: 'Fundamental',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

export interface Track {
  id: string
  title: string
  description: string
  icon: string
}

export interface LessonMeta {
  title: string
  order: number
  level: Level
  summary: string
  tags: string[]
}

export type QuizSpec =
  | { type: 'choice'; question: string; options: string[]; answer: number; explanation: string }
  | { type: 'boolean'; question: string; answer: boolean; explanation: string }
  | { type: 'short'; question: string; accept: string[]; explanation: string }

export type Segment =
  | { kind: 'html'; html: string }
  | { kind: 'embed'; name: string; props: Record<string, unknown> }
  | { kind: 'quiz'; id: string; spec: QuizSpec }
  | { kind: 'mermaid'; source: string }
  | { kind: 'error'; message: string }

export interface Heading {
  id: string
  text: string
  depth: 2 | 3
}

export interface Lesson {
  id: string
  trackId: string
  meta: LessonMeta
  segments: Segment[]
  headings: Heading[]
}
