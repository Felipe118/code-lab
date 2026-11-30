import { describe, expect, it } from 'vitest'
import { parseFrontmatter } from '../src/lib/frontmatter'

const valid = `---
title: Teste
order: 2
level: avancado
summary: Resumo
tags: [a, b]
---
# Corpo
`

describe('parseFrontmatter', () => {
  it('extrai metadados e corpo de uma lição válida', () => {
    const { meta, body } = parseFrontmatter(valid, 'x.md')
    expect(meta).toEqual({ title: 'Teste', order: 2, level: 'avancado', summary: 'Resumo', tags: ['a', 'b'] })
    expect(body.trim()).toBe('# Corpo')
  })

  it('usa lista vazia quando tags não é informado', () => {
    const raw = valid.replace('tags: [a, b]\n', '')
    expect(parseFrontmatter(raw, 'x.md').meta.tags).toEqual([])
  })

  it('falha citando o arquivo quando não há frontmatter', () => {
    expect(() => parseFrontmatter('# sem frontmatter', 'big-o/a.md')).toThrow(/big-o\/a\.md.*frontmatter ausente/)
  })

  it('falha quando o nível é inválido', () => {
    const raw = valid.replace('avancado', 'expert')
    expect(() => parseFrontmatter(raw, 'x.md')).toThrow(/level/)
  })

  it('falha quando order não é número', () => {
    const raw = valid.replace('order: 2', 'order: dois')
    expect(() => parseFrontmatter(raw, 'x.md')).toThrow(/order/)
  })

  it('falha quando o YAML é inválido', () => {
    const raw = '---\ntitle: [aberto\n---\ncorpo'
    expect(() => parseFrontmatter(raw, 'x.md')).toThrow(/YAML inválido/)
  })
})
