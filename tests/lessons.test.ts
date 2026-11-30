import { describe, expect, it } from 'vitest'
import { allLessons, loadLesson } from '../src/lib/content'
import { embeds } from '../src/embeds/registry'
import { extractHeadings } from '../src/lib/search'

const MIN_INTRO_CHARS = 300

/**
 * Analisa a abertura de uma lição: o primeiro `##` e o texto corrido que vem logo depois,
 * até o próximo título ou o primeiro bloco cercado (código, diagrama, embed, exercício).
 */
function analyzeIntro(body: string): { firstHeading: string | null; proseChars: number } {
  const lines = body.split(/\r?\n/)
  const headingIndex = lines.findIndex((line) => /^#{1,6}\s/.test(line) || /^\s*(```|~~~)/.test(line))
  if (headingIndex === -1) return { firstHeading: null, proseChars: 0 }

  const heading = /^##\s+(.+?)\s*#*\s*$/.exec(lines[headingIndex])
  if (!heading) return { firstHeading: null, proseChars: 0 }

  const prose: string[] = []
  for (const line of lines.slice(headingIndex + 1)) {
    if (/^#{1,6}\s/.test(line) || /^\s*(```|~~~)/.test(line)) break
    prose.push(line)
  }
  return { firstHeading: heading[1], proseChars: prose.join(' ').replace(/\s+/g, ' ').trim().length }
}

describe('lições', () => {
  it('renderizam sem erro, com 3+ exercícios e embeds registrados', async () => {
    for (const entry of allLessons()) {
      const lesson = await loadLesson(entry)
      const kinds = lesson.segments.map((s) => s.kind)
      expect(kinds, entry.id).not.toContain('error')
      expect(kinds.filter((k) => k === 'quiz').length, entry.id).toBeGreaterThanOrEqual(3)
      // O índice de busca precisa gerar os mesmos ids de seção que a renderização.
      expect(extractHeadings(entry.body).map((h) => h.id), entry.id).toEqual(lesson.headings.map((h) => h.id))
      for (const s of lesson.segments) if (s.kind === 'embed') expect(Object.keys(embeds), entry.id).toContain(s.name)
    }
  }, 60_000)

  it('abrem com a seção "O que é", com texto de definição antes de código, diagrama ou exercício', () => {
    for (const entry of allLessons()) {
      const { firstHeading, proseChars } = analyzeIntro(entry.body)
      expect(firstHeading, `${entry.id}: o primeiro ## deve ser "O que é ..."`).toMatch(/^O que (é|são)(\s|$)/i)
      expect(proseChars, `${entry.id}: a seção "O que é" precisa de pelo menos ${MIN_INTRO_CHARS} caracteres de texto`).toBeGreaterThanOrEqual(
        MIN_INTRO_CHARS,
      )
    }
  })
})

describe('analyzeIntro', () => {
  it('conta só o texto antes do primeiro bloco cercado ou do próximo título', () => {
    const body = ['## O que é X', '', 'Texto um.', 'Texto dois.', '', '```ts', 'codigo', '```', 'depois'].join('\n')
    expect(analyzeIntro(body)).toEqual({ firstHeading: 'O que é X', proseChars: 'Texto um. Texto dois.'.length })
  })

  it('não considera "O que é" quando um bloco de código vem antes do primeiro título', () => {
    expect(analyzeIntro('```ts\nx\n```\n\n## O que é X\n\ntexto').firstHeading).toBeNull()
  })

  it('devolve o primeiro título mesmo quando não é uma definição', () => {
    expect(analyzeIntro('## O problema\n\ntexto').firstHeading).toBe('O problema')
  })
})
