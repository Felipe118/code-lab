import { describe, expect, it } from 'vitest'
import {
  bitsToFloat,
  bitsToHex,
  decomposeFloat,
  exactDecimal,
  floatToBits,
  fromBits,
  intRange,
  toBits,
  wrapToBits,
} from '../src/lib/arquitetura/ieee754'

describe('inteiros de largura fixa', () => {
  it('representa negativos em complemento de dois', () => {
    expect(toBits(-5, 8, true)).toBe('11111011')
    expect(toBits(5, 8, true)).toBe('00000101')
    expect(toBits(-128, 8, true)).toBe('10000000')
  })

  it('converte ida e volta em toda a faixa de 8 bits', () => {
    for (const signed of [true, false]) {
      const { min, max } = intRange(8, signed)
      for (let v = min; v <= max; v += 1) expect(fromBits(toBits(v, 8, signed), signed)).toBe(v)
    }
  })

  it('rejeita valores fora da faixa e bits inválidos', () => {
    expect(() => toBits(128, 8, true)).toThrow(RangeError)
    expect(() => toBits(-1, 8, false)).toThrow(RangeError)
    expect(() => toBits(1.5, 8, true)).toThrow(RangeError)
    expect(() => fromBits('1021', false)).toThrow(RangeError)
  })

  it('faz o overflow dar a volta', () => {
    expect(wrapToBits(128, 8, true)).toBe(-128)
    expect(wrapToBits(256, 8, false)).toBe(0)
    expect(wrapToBits(-1, 8, false)).toBe(255)
  })

  it('converte bits em hexadecimal', () => {
    expect(bitsToHex('11111111')).toBe('FF')
    expect(bitsToHex('101')).toBe('5')
  })
})

describe('IEEE 754', () => {
  it('codifica 1 e -2 em 64 bits conforme o padrão', () => {
    expect(floatToBits(1, 64)).toBe('0011111111110000' + '0'.repeat(48))
    expect(floatToBits(-2, 64)).toBe('11000000000000000' + '0'.repeat(47))
  })

  it('codifica 0,15625 em 32 bits (sinal, expoente e mantissa)', () => {
    const parts = decomposeFloat(0.15625, 32)
    expect(parts.sign).toBe(0)
    expect(parts.exponentBits).toBe('01111100')
    expect(parts.mantissaBits).toBe('01000000000000000000000')
    expect(parts.exponent).toBe(-3)
    expect(parts.kind).toBe('normal')
  })

  it('reconstrói o mesmo valor a partir dos bits', () => {
    for (const x of [0, -0, 0.1, -5.75, 1e-300, 123456789.123, Number.MAX_VALUE]) {
      expect(Object.is(bitsToFloat(floatToBits(x, 64), 64), x)).toBe(true)
    }
    expect(bitsToFloat(floatToBits(0.1, 32), 32)).toBe(Math.fround(0.1))
  })

  it('classifica casos especiais', () => {
    expect(decomposeFloat(0, 64).kind).toBe('zero')
    expect(decomposeFloat(Infinity, 64).kind).toBe('infinity')
    expect(decomposeFloat(NaN, 32).kind).toBe('nan')
    expect(decomposeFloat(5e-324, 64).kind).toBe('subnormal')
    expect(decomposeFloat(-0, 64).sign).toBe(1)
  })

  it('mostra que 0,1 não é exato e que 0,5 é', () => {
    expect(exactDecimal(0.1)).toBe('0.1000000000000000055511151231257827021181583404541015625')
    expect(exactDecimal(0.5)).toBe('0.5')
    expect(exactDecimal(0.1 + 0.2)).not.toBe(exactDecimal(0.3))
  })

  it('rejeita sequência com tamanho errado', () => {
    expect(() => bitsToFloat('0101', 32)).toThrow(RangeError)
  })
})
