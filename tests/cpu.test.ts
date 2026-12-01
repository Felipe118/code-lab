import { describe, expect, it } from 'vitest'
import { cpuSteps, formatInstruction, loopProgram, sumProgram } from '../src/lib/arquitetura/cpu'

describe('cpuSteps', () => {
  it('soma a + b e grava o resultado na memória', () => {
    const last = cpuSteps(sumProgram(3, 4)).at(-1)
    expect(last?.memory[2]).toBe(7)
    expect(last?.done).toBe(true)
    expect(last?.phase).toBe('halt')
  })

  it('percorre as quatro fases em ordem para cada instrução', () => {
    const phases = cpuSteps(sumProgram(1, 2)).map((s) => s.phase)
    expect(phases.slice(0, 9)).toEqual(['start', 'fetch', 'decode', 'execute', 'writeback', 'fetch', 'decode', 'execute', 'writeback'])
  })

  it('o fetch avança o PC e carrega o registrador de instrução', () => {
    const [start, fetch] = cpuSteps(sumProgram(1, 2))
    expect(start.pc).toBe(0)
    expect(fetch.pc).toBe(1)
    expect(fetch.ir).toBe('LOAD R0, [0]')
  })

  it('conta um ciclo por fase e uma instrução concluída por write back', () => {
    const steps = cpuSteps(sumProgram(1, 2))
    const last = steps.at(-1)
    // 4 instruções com 4 fases + HALT com 3 fases
    expect(last?.cycles).toBe(19)
    expect(last?.instructions).toBe(5)
    expect(steps.every((s, i) => i === 0 || s.cycles >= steps[i - 1].cycles)).toBe(true)
  })

  it('o salto condicional reescreve o PC e o laço soma 1..n', () => {
    const steps = cpuSteps(loopProgram(4))
    expect(steps.at(-1)?.memory[2]).toBe(10)
    expect(steps.some((s) => s.phase === 'execute' && s.message.includes('salto é tomado'))).toBe(true)
    expect(steps.some((s) => s.phase === 'execute' && s.message.includes('não é tomado'))).toBe(true)
  })

  it('interrompe laços infinitos pelo limite de instruções', () => {
    const last = cpuSteps({ code: [{ op: 'ADDI', rd: 0, ra: 0, imm: 1 }, { op: 'JNZ', ra: 0, target: 0 }], memory: [] }, 20).at(-1)
    expect(last?.done).toBe(true)
    expect(last?.message).toContain('Limite')
  })

  it('termina quando o PC sai do programa', () => {
    const last = cpuSteps({ code: [{ op: 'ADDI', rd: 0, ra: 0, imm: 1 }], memory: [] }).at(-1)
    expect(last?.done).toBe(true)
    expect(last?.registers[0]).toBe(1)
  })

  it('formata instruções', () => {
    expect(formatInstruction({ op: 'ADD', rd: 2, ra: 0, rb: 1 })).toBe('ADD R2, R0, R1')
    expect(formatInstruction({ op: 'HALT' })).toBe('HALT')
  })
})
