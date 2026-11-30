import { describe, expect, it } from 'vitest'
import { buildIndex } from '../src/lib/content'

const file = (title: string, order: number): string =>
  `---\ntitle: ${title}\norder: ${order}\nlevel: fundamental\nsummary: s\n---\ncorpo`

describe('buildIndex', () => {
  it('ordena por order e monta id a partir de pasta e arquivo', () => {
    const entries = buildIndex({
      '/src/content/big-o/b.md': file('B', 2),
      '/src/content/big-o/a.md': file('A', 1),
    })
    expect(entries.map((e) => e.id)).toEqual(['big-o/a', 'big-o/b'])
    expect(entries[0]).toMatchObject({ trackId: 'big-o', slug: 'a' })
  })

  it('ignora rascunhos que começam com underline', () => {
    const entries = buildIndex({ '/src/content/big-o/_rascunho.md': file('R', 1) })
    expect(entries).toEqual([])
  })

  it('falha quando a pasta não está registrada como trilha', () => {
    expect(() => buildIndex({ '/src/content/outra/a.md': file('A', 1) }, new Set(['big-o']))).toThrow(/não está registrada/)
  })

  it('propaga erro de frontmatter com o caminho do arquivo', () => {
    expect(() => buildIndex({ '/src/content/big-o/a.md': 'sem frontmatter' })).toThrow(/\/src\/content\/big-o\/a\.md/)
  })
})
