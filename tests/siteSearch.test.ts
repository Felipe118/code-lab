import { describe, expect, it } from 'vitest'
import type { LessonEntry } from '../src/lib/content'
import { buildSearchIndex, extractHeadings, searchEntries } from '../src/lib/search'

function lesson(slug: string, title: string, body: string, extra: Partial<LessonEntry['meta']> = {}): LessonEntry {
  return {
    id: `trilha/${slug}`,
    trackId: 'trilha',
    slug,
    body,
    meta: { title, order: 1, level: 'fundamental', summary: 'resumo', tags: [], ...extra },
  }
}

describe('extractHeadings', () => {
  it('extrai h2 e h3 com ids sem acento', () => {
    const headings = extractHeadings('# Título\n\n## Análise de laços\n\n### Árvore de recursão\n\n#### Fundo')
    expect(headings).toEqual([
      { id: 'analise-de-lacos', text: 'Análise de laços' },
      { id: 'arvore-de-recursao', text: 'Árvore de recursão' },
    ])
  })

  it('ignora títulos dentro de blocos de código', () => {
    const body = ['## Real', '', '```md', '## Falso', '```', '', '## Outro'].join('\n')
    expect(extractHeadings(body).map((h) => h.text)).toEqual(['Real', 'Outro'])
  })

  it('numera ids de títulos repetidos como a renderização faz', () => {
    const ids = extractHeadings('## Exemplo\n\n## Exemplo\n\n## Exemplo').map((h) => h.id)
    expect(ids).toEqual(['exemplo', 'exemplo-1', 'exemplo-2'])
  })

  it('remove marcações de código e ênfase do texto', () => {
    expect(extractHeadings('## O `mid` **correto**')[0]).toEqual({ id: 'o-mid-correto', text: 'O mid correto' })
  })
})

describe('searchEntries', () => {
  const index = buildSearchIndex([
    lesson('busca-binaria', 'Busca binária', '## O problema\n\n## Armadilhas comuns\n', { tags: ['divisão e conquista'] }),
    lesson('big-o', 'O que é Big O', '## Armadilhas comuns\n\n## Resumo\n', { summary: 'custo de algoritmos' }),
  ])

  it('encontra lições pelo título, ignorando acento e caixa', () => {
    const results = searchEntries(index, 'BINARIA')
    expect(results[0].entry).toMatchObject({ kind: 'lesson', slug: 'busca-binaria' })
  })

  it('encontra lições pelo resumo e pelas tags', () => {
    expect(searchEntries(index, 'custo')[0].entry.slug).toBe('big-o')
    expect(searchEntries(index, 'conquista')[0].entry.slug).toBe('busca-binaria')
  })

  it('encontra seções e informa o id para navegar até elas', () => {
    const results = searchEntries(index, 'armadilhas')
    expect(results).toHaveLength(2)
    expect(results[0].entry).toMatchObject({ kind: 'section', sectionId: 'armadilhas-comuns' })
  })

  it('exige que todos os termos casem', () => {
    expect(searchEntries(index, 'busca banana')).toEqual([])
  })

  it('combina termos do título da lição e da seção', () => {
    const results = searchEntries(index, 'binaria problema')
    expect(results[0].entry).toMatchObject({ kind: 'section', text: 'O problema', slug: 'busca-binaria' })
  })

  it('coloca título de lição acima de seção e de resumo', () => {
    const results = searchEntries(index, 'busca')
    expect(results[0].entry.kind).toBe('lesson')
  })

  it('devolve lista vazia para consulta vazia e respeita o limite', () => {
    expect(searchEntries(index, '   ')).toEqual([])
    expect(searchEntries(index, 'a', 2).length).toBeLessThanOrEqual(2)
  })
})
