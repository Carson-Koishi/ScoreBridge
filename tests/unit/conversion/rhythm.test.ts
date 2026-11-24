// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { rational as q } from '@/core/model/rational'
import { convertScore } from '@/core/conversion/convertScore'
import { converted, n, options, score } from '../../helpers/conversion'
import type { RestEvent } from '@/core/model/scoreDocument'

describe('exact rhythm and rests', () => {
  it.each([
    ['whole',4,1,0,3], ['half',2,1,0,1], ['quarter',1,1,0,0],
    ['eighth',1,2,1,0], ['16th',1,4,2,0], ['32nd',1,8,3,0], ['64th',1,16,4,0],
  ] as const)('converts %s and its single/double dots', (type,num,den,underlines,extensionCount) => {
    for (const [dots, factor, divisor] of [[0,1,1],[1,3,2],[2,7,4]]) {
      const durationQ = q(num * factor, den * divisor)
      const input = score([[n('C',0,4,{ durationQ, written: { type, dots } })]])
      const event = converted(input).measures[0].events[0]
      expect(event.durationQ).toEqual(durationQ)
      expect(event.rhythm).toEqual({ kind: 'written', baseType: type, baseDurationQ: q(num,den), augmentationDots: dots, underlines, extensionCount })
    }
  })
  it('keeps long/short/dotted rests as single source events with no octave or pitch fields', () => {
    for (const [type, num, den, dots] of [['half',2,1,0],['eighth',1,2,0],['quarter',3,2,1]] as const) {
      const { pitch: _pitch, accidental: _accidental, chordOf: _chord, ties: _ties, ...base } = n()
      const rest: RestEvent = { ...base, kind: 'rest', measureRest: false, durationQ: q(num,den), written: { type,dots } }
      const [event] = converted(score([[rest]])).measures[0].events
      expect(event).toMatchObject({ kind: 'rest', digit: 0, durationQ: q(num,den), rhythm: { extensionCount: 0, augmentationDots: dots } })
      expect(event).not.toHaveProperty('octaveShift')
      expect(event).not.toHaveProperty('sourcePitch')
    }
  })
  it('supports whole-measure rests without a type and preserves non-4/4 durations', () => {
    const rest = { ...n(), kind: 'rest' as const, measureRest: true, durationQ: q(3), written: { type: null, dots: 0 } }
    expect(converted(score([[rest]])).measures[0].events[0]).toMatchObject({ durationQ: q(3), rhythm: { kind: 'measure-rest', baseType: null } })
  })
  it('treats a whole glyph on a full-measure rest as a bar rest, not four quarters', () => {
    const rest = { ...n(), kind: 'rest' as const, measureRest: true, durationQ: q(3), written: { type: 'whole', dots: 0 } }
    expect(converted(score([[rest]])).measures[0].events[0]).toMatchObject({ durationQ: q(3), rhythm: { kind: 'measure-rest', baseType: 'whole' } })
  })
  it('rejects a claimed full-measure rest occupying only part of a measure', () => {
    const rest = { ...n(), kind: 'rest' as const, measureRest: true, written: { type: null, dots: 0 } }
    expect(convertScore(score([[rest,n()]]),options)).toMatchObject({ status: 'invalid', diagnostics: [{ code: 'INVALID_MEASURE_REST' }] })
  })
  it.each([
    [{ type: 'quarter', dots: 0 }, q(2)], [{ type: null, dots: 0 }, q(1)],
    [{ type: '128th', dots: 0 }, q(1,32)], [{ type: 'quarter', dots: 3 }, q(15,8)],
  ])('does not guess unsupported or conflicting written durations', (written, durationQ) => {
    const result = convertScore(score([[n('C',0,4,{ written,durationQ })]]), options)
    expect(result.status).toBe('unsupported')
    expect(result.diagnostics[0].code).toBe('UNSUPPORTED_NOTATED_DURATION')
    expect(result).not.toHaveProperty('value')
  })
})
