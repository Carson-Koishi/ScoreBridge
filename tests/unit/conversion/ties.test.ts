// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { convertScore } from '@/core/conversion/convertScore'
import { rational as q } from '@/core/model/rational'
import { converted, n, notes, options, score } from '../../helpers/conversion'

describe('tie validation and links', () => {
  it('links within/across measures and tie chains without merging notes or changing time', () => {
    const input = score([[n('C',0,4,{ ties: ['start'] }), n('C',0,4,{ ties: ['stop','start'] })],[n('C',0,4,{ ties: ['stop'] })]])
    const result = converted(input)
    expect(result.ties).toEqual([{ fromEventId: 'P1:m0:e0', toEventId: 'P1:m0:e1' },{ fromEventId: 'P1:m0:e1', toEventId: 'P1:m1:e0' }])
    expect(result.measures.flatMap((m) => m.events)).toHaveLength(3)
    expect(result.measures.map((m) => m.durationQ)).toEqual([q(2),q(1)])
  })
  it('accepts enharmonic ties using actual pitch while retaining both spellings', () => {
    const result = converted(score([[n('C',1,4,{ ties: ['start'] }),n('D',-1,4,{ ties: ['stop'] })]]))
    expect(result.ties).toHaveLength(1)
    expect(result.measures[0].events).toMatchObject([{ degree: 1, alteration: 1 },{ degree: 2, alteration: -1 }])
  })
  it('suppresses tied continuation accidentals across a bar without setting a new-bar attack state', () => {
    const input = score([[n('F',1,4,{ ties: ['start'] })],[n('F',1,4,{ ties: ['stop'] }), n('F',1),n('F')]])
    expect(notes(input).map((e) => e.displayAccidental)).toEqual(['sharp',null,'sharp','natural'])
    expect(notes(input, { accidentalPolicy: 'explicit' }).map((e) => e.displayAccidental)).toEqual(['sharp','sharp','sharp',null])
  })
  it.each([
    [n('C',0,4,{ ties: ['stop'] })],
    [n('C',0,4,{ ties: ['start'] })],
    [n('C',0,4,{ ties: ['start'] }),n('D',0,4,{ ties: ['stop'] })],
    [n('C',0,4,{ ties: ['start'] }),n('C')],
    [n('C',0,4,{ ties: ['start','start'] })],
  ])('rejects dangling, missing, wrong-pitch and duplicate tie endpoints (%#)', (...events) => {
    const result = convertScore(score([events]),options)
    expect(result.status).toBe('invalid')
    expect(result.diagnostics[0]).toMatchObject({ code: 'INVALID_TIE', source: expect.any(Object) })
    expect(result).not.toHaveProperty('value')
  })
  it('rejects a tie spanning a silent gap or rest', () => {
    for (const middle of [n('E',0,4,{ voiceId: '2' }), { ...n(), kind: 'rest' as const, measureRest: false }]) {
      const result = convertScore(score([[n('C',0,4,{ ties: ['start'] }),middle,n('C',0,4,{ ties: ['stop'] })]]), options)
      expect(result).toMatchObject({ status: 'invalid', diagnostics: [{ code: 'INVALID_TIE' }] })
    }
  })
})
