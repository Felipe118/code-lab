import { describe, expect, it } from 'vitest'
import { lcsSteps, type DpStep } from '../src/lib/algorithms/dp'

function last(steps: DpStep[]): DpStep {
  return steps[steps.length - 1]
}

function isSubsequence(small: string, big: string): boolean {
  let index = 0
  for (const char of big) if (index < small.length && char === small[index]) index += 1
  return index === small.length
}

describe('lcsSteps', () => {
  it('encontra o comprimento 4 no exemplo clássico ABCBDAB e BDCABA', () => {
    const final = last(lcsSteps('ABCBDAB', 'BDCABA'))
    expect(final.table[7][6]).toBe(4)
    expect(final.lcs).toHaveLength(4)
  })

  it('a subsequência encontrada aparece nos dois textos', () => {
    const pairs: Array<[string, string]> = [
      ['ABCBDAB', 'BDCABA'],
      ['AGGTAB', 'GXTXAYB'],
      ['PROGRAMA', 'PROGRESSO'],
    ]
    for (const [a, b] of pairs) {
      const final = last(lcsSteps(a, b))
      expect(isSubsequence(final.lcs, a)).toBe(true)
      expect(isSubsequence(final.lcs, b)).toBe(true)
      expect(final.lcs.length).toBe(final.table[a.length][b.length])
    }
  })

  it('AGGTAB e GXTXAYB têm subsequência comum GTAB', () => {
    expect(last(lcsSteps('AGGTAB', 'GXTXAYB')).lcs).toBe('GTAB')
  })

  it('textos iguais dão o próprio texto', () => {
    expect(last(lcsSteps('ABC', 'ABC')).lcs).toBe('ABC')
  })

  it('textos sem nada em comum dão resultado vazio', () => {
    const final = last(lcsSteps('ABC', 'XYZ'))
    expect(final.lcs).toBe('')
    expect(final.message).toContain('nenhum caractere em comum')
  })

  it('lida com textos vazios', () => {
    expect(last(lcsSteps('', 'ABC')).done).toBe(true)
    expect(last(lcsSteps('', '')).table).toEqual([[0]])
  })

  it('preenche uma célula por passo, em ordem de linha', () => {
    const steps = lcsSteps('AB', 'AB')
    const filled = steps.filter((step) => step.cell && step.sources.length > 0 && step.path.length === 0)
    expect(filled.map((step) => step.cell)).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 2],
    ])
  })

  it('cada célula só usa vizinhas já calculadas', () => {
    for (const step of lcsSteps('ABCBDAB', 'BDCABA')) {
      for (const [i, j] of step.sources) expect(step.table[i][j]).not.toBeNull()
    }
  })

  it('só o último passo está marcado como concluído e todos têm mensagem', () => {
    const steps = lcsSteps('ABCBDAB', 'BDCABA')
    expect(steps.slice(0, -1).every((step) => step.done === false)).toBe(true)
    expect(last(steps).done).toBe(true)
    expect(steps.every((step) => typeof step.message === 'string' && step.message !== '')).toBe(true)
  })

  it('gera retratos independentes da tabela', () => {
    const steps = lcsSteps('AB', 'AB')
    const snapshot = JSON.stringify(steps[0].table)
    steps[1].table[0][0] = 99
    expect(JSON.stringify(steps[0].table)).toBe(snapshot)
  })
})
