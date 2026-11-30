import type { LessonEntry } from './content'
import { slugify } from './markdown'
import { normalizeAnswer } from './quiz'

export interface SearchEntry {
  kind: 'lesson' | 'section'
  lessonId: string
  trackId: string
  slug: string
  lessonTitle: string
  /** Texto do resultado: o título da lição ou o título da seção. */
  text: string
  /** Id do título na lição (só para seções). */
  sectionId?: string
  /** Texto normalizado usado na busca. */
  haystack: string
  /** Texto normalizado do título da lição (para dar mais peso). */
  title: string
}

export interface SearchResult {
  entry: SearchEntry
  score: number
}

export interface SectionHeading {
  id: string
  text: string
}

/** Texto do título sem marcações Markdown básicas (código, ênfase, links). */
function plainHeading(raw: string): string {
  return raw
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim()
}

/**
 * Extrai os títulos `##` e `###` do corpo de uma lição, ignorando blocos de código.
 * Os ids seguem a mesma regra da renderização (slug sem acento, sufixo -1, -2 para repetidos).
 */
export function extractHeadings(body: string): SectionHeading[] {
  const headings: SectionHeading[] = []
  const seen = new Map<string, number>()
  let fence: string | null = null

  for (const line of body.split(/\r?\n/)) {
    const marker = /^\s*(```+|~~~+)/.exec(line)
    if (marker) {
      if (fence === null) fence = marker[1][0]
      else if (marker[1][0] === fence) fence = null
      continue
    }
    if (fence !== null) continue

    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line)
    if (!match) continue

    const text = plainHeading(match[2])
    const base = slugify(text)
    if (base === '') continue
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    headings.push({ id: count === 0 ? base : `${base}-${count}`, text })
  }
  return headings
}

export function buildSearchIndex(lessons: readonly LessonEntry[]): SearchEntry[] {
  const index: SearchEntry[] = []

  for (const lesson of lessons) {
    const title = normalizeAnswer(lesson.meta.title)
    const base = { lessonId: lesson.id, trackId: lesson.trackId, slug: lesson.slug, lessonTitle: lesson.meta.title, title }

    index.push({
      ...base,
      kind: 'lesson',
      text: lesson.meta.title,
      haystack: normalizeAnswer(`${lesson.meta.title} ${lesson.meta.summary} ${lesson.meta.tags.join(' ')}`),
    })

    for (const heading of extractHeadings(lesson.body)) {
      index.push({
        ...base,
        kind: 'section',
        text: heading.text,
        sectionId: heading.id,
        haystack: normalizeAnswer(heading.text),
      })
    }
  }
  return index
}

/** Pontuação de um item para os termos da busca, ou 0 se algum termo não casar. */
function scoreEntry(entry: SearchEntry, terms: readonly string[], phrase: string): number {
  if (entry.kind === 'lesson') {
    if (!terms.every((term) => entry.haystack.includes(term))) return 0
    if (terms.every((term) => entry.title.includes(term))) return entry.title.startsWith(phrase) ? 120 : 100
    return 40
  }

  if (terms.every((term) => entry.haystack.includes(term))) return entry.haystack.startsWith(phrase) ? 70 : 60
  // Termos espalhados entre o título da lição e o da seção.
  const combined = `${entry.title} ${entry.haystack}`
  return terms.every((term) => combined.includes(term)) ? 30 : 0
}

export function searchEntries(index: readonly SearchEntry[], query: string, limit = 12): SearchResult[] {
  const phrase = normalizeAnswer(query)
  if (phrase === '') return []
  const terms = phrase.split(' ')

  return index
    .map((entry, position) => ({ entry, score: scoreEntry(entry, terms, phrase), position }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .slice(0, limit)
    .map(({ entry, score }) => ({ entry, score }))
}
