import { tracks } from '@/content/trilhas'
import { parseFrontmatter } from './frontmatter'
import { ensureHighlighter } from './highlight'
import { renderMarkdown } from './markdown'
import type { Lesson, LessonMeta } from './types'

export interface LessonEntry {
  id: string
  trackId: string
  slug: string
  meta: LessonMeta
  body: string
}

const PATH_RE = /\/content\/([^/]+)\/([^/]+)\.md$/

/**
 * Monta o índice de lições a partir de um mapa caminho -> conteúdo bruto.
 * Arquivos cujo nome começa com "_" são ignorados (rascunhos).
 */
export function buildIndex(files: Record<string, string>, knownTrackIds?: ReadonlySet<string>): LessonEntry[] {
  const entries: LessonEntry[] = []

  for (const [path, raw] of Object.entries(files)) {
    const match = PATH_RE.exec(path)
    if (!match) continue
    const [, trackId, slug] = match
    if (slug.startsWith('_')) continue
    if (knownTrackIds && !knownTrackIds.has(trackId)) {
      throw new Error(`[corelab] ${path}: pasta "${trackId}" não está registrada em src/content/trilhas.ts`)
    }
    const { meta, body } = parseFrontmatter(raw, path)
    entries.push({ id: `${trackId}/${slug}`, trackId, slug, meta, body })
  }

  return entries.sort((a, b) => a.meta.order - b.meta.order || a.slug.localeCompare(b.slug))
}

const files = import.meta.glob('/src/content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const index = buildIndex(files, new Set(tracks.map((track) => track.id)))

export function allLessons(): readonly LessonEntry[] {
  return index
}

export function lessonsOf(trackId: string): LessonEntry[] {
  return index.filter((entry) => entry.trackId === trackId)
}

export function getEntry(trackId: string, slug: string): LessonEntry | undefined {
  return index.find((entry) => entry.trackId === trackId && entry.slug === slug)
}

export function getEntryById(id: string): LessonEntry | undefined {
  return index.find((entry) => entry.id === id)
}

export function neighbors(entry: LessonEntry): { prev?: LessonEntry; next?: LessonEntry } {
  const siblings = lessonsOf(entry.trackId)
  const position = siblings.findIndex((item) => item.id === entry.id)
  return { prev: siblings[position - 1], next: siblings[position + 1] }
}

const cache = new Map<string, Lesson>()

/** Renderiza a lição sob demanda (o destaque de código é carregado na primeira chamada). */
export async function loadLesson(entry: LessonEntry): Promise<Lesson> {
  const cached = cache.get(entry.id)
  if (cached) return cached

  const highlight = await ensureHighlighter()
  const { segments, headings } = renderMarkdown(entry.body, entry.id, highlight)
  const lesson: Lesson = { id: entry.id, trackId: entry.trackId, meta: entry.meta, segments, headings }
  cache.set(entry.id, lesson)
  return lesson
}
