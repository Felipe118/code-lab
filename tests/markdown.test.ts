import { describe, expect, it } from 'vitest'
import { renderMarkdown, slugify } from '../src/lib/markdown'

describe('renderMarkdown', () => {
  it('separa embed, quiz e mermaid em segmentos próprios, preservando a ordem', () => {
    const source = [
      'Texto antes.',
      '',
      '```embed',
      'name: big-o/GrowthChart',
      'props: { max: 50 }',
      '```',
      '',
      '```mermaid',
      'flowchart LR',
      '  A --> B',
      '```',
      '',
      'Texto depois.',
    ].join('\n')

    const { segments } = renderMarkdown(source, 'big-o/x')
    expect(segments.map((s) => s.kind)).toEqual(['html', 'embed', 'mermaid', 'html'])
    expect(segments[1]).toEqual({ kind: 'embed', name: 'big-o/GrowthChart', props: { max: 50 } })
  })

  it('gera ids de quiz estáveis pela ordem dos blocos', () => {
    const quiz = (n: number): string =>
      `\`\`\`quiz\ntype: boolean\nquestion: Pergunta ${n}\nanswer: true\nexplanation: ok\n\`\`\`\n`
    const { segments } = renderMarkdown(`${quiz(1)}\n${quiz(2)}`, 'big-o/x')
    const ids = segments.flatMap((s) => (s.kind === 'quiz' ? [s.id] : []))
    expect(ids).toEqual(['big-o/x#0', 'big-o/x#1'])
  })

  it('transforma bloco embed sem name em segmento de erro, sem quebrar o resto', () => {
    const { segments } = renderMarkdown('```embed\nprops: {}\n```\n\nDepois.', 'a/b')
    expect(segments[0]).toMatchObject({ kind: 'error' })
    expect(segments[1]).toMatchObject({ kind: 'html' })
  })

  it('transforma YAML inválido de quiz em segmento de erro', () => {
    const { segments } = renderMarkdown('```quiz\nquestion: [aberto\n```', 'a/b')
    expect(segments).toHaveLength(1)
    expect(segments[0].kind).toBe('error')
  })

  it('mantém blocos de código comuns dentro do HTML com botão de copiar', () => {
    const { segments } = renderMarkdown('```ts\nconst a = 1\n```', 'a/b')
    expect(segments).toHaveLength(1)
    const first = segments[0]
    expect(first.kind === 'html' && first.html).toContain('data-copy')
    expect(first.kind === 'html' && first.html).toContain('const a = 1')
  })

  it('usa o destacador quando ele reconhece a linguagem e cai para texto simples quando não', () => {
    const highlight = (code: string, lang: string): string | null =>
      lang === 'ts' ? `<pre class="shiki">${code}</pre>` : null
    const ts = renderMarkdown('```ts\nx\n```', 'a/b', highlight).segments[0]
    const other = renderMarkdown('```zzz\nx\n```', 'a/b', highlight).segments[0]
    expect(ts.kind === 'html' && ts.html).toContain('class="shiki"')
    expect(other.kind === 'html' && other.html).toContain('class="plain"')
  })

  it('extrai títulos h2 e h3 com ids sem acento e ignora outros níveis', () => {
    const { headings } = renderMarkdown('# Título\n\n## Análise de laços\n\n### O(n²) e `código`\n\n#### Fundo', 'a/b')
    expect(headings).toEqual([
      { id: 'analise-de-lacos', text: 'Análise de laços', depth: 2 },
      { id: 'o-n-e-codigo', text: 'O(n²) e código', depth: 3 },
    ])
  })

  it('não deixa HTML cru passar', () => {
    const { segments } = renderMarkdown('<script>alert(1)</script>', 'a/b')
    const first = segments[0]
    expect(first.kind === 'html' && first.html).not.toContain('<script>')
  })
})

describe('slugify', () => {
  it('remove acentos e pontuação', () => {
    expect(slugify('Ordenação & Busca!')).toBe('ordenacao-busca')
  })
})
