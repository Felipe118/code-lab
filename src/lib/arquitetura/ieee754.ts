export type FloatFormat = 32 | 64
export type FloatKind = 'zero' | 'subnormal' | 'normal' | 'infinity' | 'nan'

interface FormatSpec {
  exponentBits: number
  mantissaBits: number
  bias: number
}

export const FLOAT_FORMATS: Record<FloatFormat, FormatSpec> = {
  32: { exponentBits: 8, mantissaBits: 23, bias: 127 },
  64: { exponentBits: 11, mantissaBits: 52, bias: 1023 },
}

export interface FloatParts {
  sign: 0 | 1
  exponentBits: string
  mantissaBits: string
  /** Valor inteiro do campo de expoente, como está guardado (com viés). */
  exponentField: number
  /** Expoente real (campo menos o viés). Para subnormais usa 1 - viés. */
  exponent: number
  kind: FloatKind
  /** Valor realmente guardado (para 32 bits, já arredondado para float32). */
  value: number
}

/* ---------- inteiros de largura fixa ---------- */

export function intRange(bits: number, signed: boolean): { min: number; max: number } {
  return signed ? { min: -(2 ** (bits - 1)), max: 2 ** (bits - 1) - 1 } : { min: 0, max: 2 ** bits - 1 }
}

/** Faz o valor "dar a volta" para caber em `bits` bits (comportamento do overflow em hardware). */
export function wrapToBits(value: number, bits: number, signed: boolean): number {
  const modulus = 2 ** bits
  const unsigned = ((value % modulus) + modulus) % modulus
  return signed && unsigned >= modulus / 2 ? unsigned - modulus : unsigned
}

/** Representação em bits (complemento de dois quando negativo). Lança RangeError fora da faixa. */
export function toBits(value: number, bits: number, signed: boolean): string {
  const { min, max } = intRange(bits, signed)
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${value} não cabe em ${bits} bits ${signed ? 'com' : 'sem'} sinal`)
  }
  const unsigned = value < 0 ? value + 2 ** bits : value
  return unsigned.toString(2).padStart(bits, '0')
}

export function fromBits(bits: string, signed: boolean): number {
  if (!/^[01]+$/.test(bits)) throw new RangeError('A sequência deve conter apenas 0 e 1')
  const unsigned = Number.parseInt(bits, 2)
  return signed && bits[0] === '1' ? unsigned - 2 ** bits.length : unsigned
}

export function bitsToHex(bits: string): string {
  const padded = bits.padStart(Math.ceil(bits.length / 4) * 4, '0')
  let hex = ''
  for (let i = 0; i < padded.length; i += 4) hex += Number.parseInt(padded.slice(i, i + 4), 2).toString(16)
  return hex.toUpperCase()
}

/* ---------- IEEE 754 ---------- */

export function floatToBits(x: number, format: FloatFormat): string {
  const view = new DataView(new ArrayBuffer(format / 8))
  if (format === 32) view.setFloat32(0, x)
  else view.setFloat64(0, x)
  let bits = ''
  for (let i = 0; i < view.byteLength; i += 1) bits += view.getUint8(i).toString(2).padStart(8, '0')
  return bits
}

export function bitsToFloat(bits: string, format: FloatFormat): number {
  if (bits.length !== format || !/^[01]+$/.test(bits)) {
    throw new RangeError(`Esperados ${format} bits (apenas 0 e 1)`)
  }
  const view = new DataView(new ArrayBuffer(format / 8))
  for (let i = 0; i < view.byteLength; i += 1) view.setUint8(i, Number.parseInt(bits.slice(i * 8, i * 8 + 8), 2))
  return format === 32 ? view.getFloat32(0) : view.getFloat64(0)
}

export function decomposeBits(bits: string, format: FloatFormat): FloatParts {
  const spec = FLOAT_FORMATS[format]
  const exponentBits = bits.slice(1, 1 + spec.exponentBits)
  const mantissaBits = bits.slice(1 + spec.exponentBits)
  const exponentField = Number.parseInt(exponentBits, 2)
  const maxField = 2 ** spec.exponentBits - 1
  const mantissaIsZero = !mantissaBits.includes('1')

  let kind: FloatKind
  if (exponentField === maxField) kind = mantissaIsZero ? 'infinity' : 'nan'
  else if (exponentField === 0) kind = mantissaIsZero ? 'zero' : 'subnormal'
  else kind = 'normal'

  return {
    sign: bits[0] === '1' ? 1 : 0,
    exponentBits,
    mantissaBits,
    exponentField,
    exponent: (exponentField === 0 ? 1 : exponentField) - spec.bias,
    kind,
    value: bitsToFloat(bits, format),
  }
}

export function decomposeFloat(x: number, format: FloatFormat): FloatParts {
  return decomposeBits(floatToBits(x, format), format)
}

/** Valor decimal exato guardado, sem zeros finais (até 100 casas decimais). */
export function exactDecimal(value: number): string {
  if (!Number.isFinite(value)) return String(value)
  if (Math.abs(value) >= 1e21) return String(value)
  const text = value.toFixed(100)
  return text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text
}

/** Fórmula legível do valor representado por um conjunto de partes. */
export function describeFloat(parts: FloatParts, format: FloatFormat): string {
  const sign = parts.sign === 1 ? '-1' : '+1'
  switch (parts.kind) {
    case 'zero':
      return `Zero (${parts.sign === 1 ? 'negativo' : 'positivo'}): expoente e mantissa são todos 0.`
    case 'infinity':
      return `${parts.sign === 1 ? '-' : '+'}Infinito: expoente com todos os bits 1 e mantissa 0.`
    case 'nan':
      return 'NaN (não é um número): expoente com todos os bits 1 e mantissa diferente de 0.'
    case 'subnormal':
      return `${sign} × 0,mantissa × 2^${parts.exponent} (subnormal: sem o "1" implícito)`
    default:
      return `${sign} × 1,mantissa × 2^${parts.exponent} (campo ${parts.exponentField} - viés ${FLOAT_FORMATS[format].bias})`
  }
}
