import { expect, it } from 'vitest'
import { allLessons, loadLesson } from '../src/lib/content'
import { embeds } from '../src/embeds/registry'
import { extractHeadings } from '../src/lib/search'
it('todas as lições renderizam sem erro, com 3+ exercícios e embeds registrados', async () => {
  for (const entry of allLessons()) {
    const lesson = await loadLesson(entry)
    const kinds = lesson.segments.map((s) => s.kind)
    expect(kinds, entry.id).not.toContain('error')
    expect(kinds.filter((k) => k === 'quiz').length, entry.id).toBeGreaterThanOrEqual(3)
    // O índice de busca precisa gerar os mesmos ids de seção que a renderização.
    expect(extractHeadings(entry.body).map((h) => h.id), entry.id).toEqual(lesson.headings.map((h) => h.id))
    for (const s of lesson.segments) if (s.kind === 'embed') expect(Object.keys(embeds), entry.id).toContain(s.name)
  }
})
