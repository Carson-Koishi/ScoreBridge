export interface Rational { readonly numerator: number; readonly denominator: number }

const MAX = BigInt(Number.MAX_SAFE_INTEGER)
function normalized(n: bigint, d: bigint): Rational {
  if (d === 0n) throw new RangeError('Zero denominator')
  if (d < 0n) { n = -n; d = -d }
  let a = n < 0n ? -n : n
  let b = d
  while (b !== 0n) { const remainder = a % b; a = b; b = remainder }
  n /= a
  d /= a
  if (n < -MAX || n > MAX || d > MAX) throw new RangeError('Rational exceeds safe integer range')
  return { numerator: Number(n), denominator: Number(d) }
}

export function rational(numerator: number, denominator = 1): Rational {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) throw new RangeError('Expected safe integers')
  return normalized(BigInt(numerator), BigInt(denominator))
}

export function decimal(value: string): Rational {
  const text = value.trim()
  if (text.length > 128 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) throw new RangeError('Invalid decimal')
  const negative = text.startsWith('-')
  const [whole, fraction = ''] = text.replace(/^[+-]/, '').split('.')
  return normalized(BigInt((whole || '0') + fraction) * (negative ? -1n : 1n), 10n ** BigInt(fraction.length))
}

export function add(a: Rational, b: Rational): Rational {
  return normalized(BigInt(a.numerator) * BigInt(b.denominator) + BigInt(b.numerator) * BigInt(a.denominator), BigInt(a.denominator) * BigInt(b.denominator))
}
export function subtract(a: Rational, b: Rational): Rational { return add(a, { numerator: -b.numerator, denominator: b.denominator }) }
export function divide(a: Rational, b: Rational): Rational {
  return normalized(BigInt(a.numerator) * BigInt(b.denominator), BigInt(a.denominator) * BigInt(b.numerator))
}
export function compare(a: Rational, b: Rational): number {
  const delta = BigInt(a.numerator) * BigInt(b.denominator) - BigInt(b.numerator) * BigInt(a.denominator)
  return delta < 0n ? -1 : delta > 0n ? 1 : 0
}
