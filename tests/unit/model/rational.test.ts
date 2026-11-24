// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { add, compare, decimal, divide, rational, subtract } from '@/core/model/rational'

describe('exact quarter-note time arithmetic', () => {
  it('reduces fractions and normalizes zero and denominator signs', () => {
    expect(rational(6, 8)).toEqual({ numerator: 3, denominator: 4 })
    expect(rational(0, 6)).toEqual({ numerator: 0, denominator: 1 })
    expect(rational(1, -3)).toEqual({ numerator: -1, denominator: 3 })
  })
  it('adds tuple-sized fractions without floating point accumulation', () => {
    expect(add({ numerator: 1, denominator: 3 }, { numerator: 2, denominator: 3 })).toEqual({ numerator: 1, denominator: 1 })
    expect(subtract({ numerator: 1, denominator: 4 }, { numerator: 1, denominator: 2 })).toEqual({ numerator: -1, denominator: 4 })
    expect(divide({ numerator: 3, denominator: 2 }, { numerator: 3, denominator: 1 })).toEqual({ numerator: 1, denominator: 2 })
    expect(compare({ numerator: 2, denominator: 3 }, { numerator: 3, denominator: 4 })).toBe(-1)
  })
  it('parses MusicXML decimals exactly', () => {
    expect(decimal(' 0.125 ')).toEqual({ numerator: 1, denominator: 8 })
    expect(decimal('-0.5')).toEqual({ numerator: -1, denominator: 2 })
    expect(decimal('+4.0')).toEqual({ numerator: 4, denominator: 1 })
  })
  it.each(['NaN', 'Infinity', '1e3', '', '1/2', '2x'])('rejects non-decimal values %s', (value) => {
    expect(() => decimal(value)).toThrow()
  })
  it('rejects unsafe arithmetic instead of silently rounding', () => {
    expect(() => rational(1, 0)).toThrow()
    expect(() => rational(0.1)).toThrow()
    expect(() => rational(Number.MAX_SAFE_INTEGER + 1)).toThrow()
    expect(() => add({ numerator: Number.MAX_SAFE_INTEGER, denominator: 1 }, { numerator: 1, denominator: 1 })).toThrow()
  })
})
