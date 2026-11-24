// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { convertScore } from '@/core/conversion/convertScore'
import { rational as q } from '@/core/model/rational'
import type { ConversionOptions } from '@/core/model/jianpuDocument'
import { converted, n, options, score } from '../../helpers/conversion'

describe('conversion contract and timing', () => {
  it('is deterministic, JSON serializable and never mutates its frozen input/options', () => {
    function freeze(value: unknown) {
      if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(freeze) }
    }
    const input = score([[n('C',1),n('D',-1)],[n('G',0,5)]])
    const before = JSON.stringify(input)
    freeze(input); freeze(options)
    const result = converted(input)
    expect(converted(input)).toEqual(result)
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
    expect(JSON.stringify(input)).toBe(before)
    expect(result.measures.map((m) => m.events.map((e) => e.source))).toEqual(input.parts[0].measures.map((m) => m.events.map((e) => e.source)))
    const changed = converted(input, { referenceTonicOctave: 3 })
    expect(changed.measures[0].events[0]).toMatchObject({ octaveShift: 1, sourcePitch: { step: 'C', alter: 1, octave: 4 } })
  })
  it('retains gaps, empty measures and a selected voice without reexecuting the XML cursor', () => {
    const input = score([[n(),n('E',0,4,{ voiceId: '2' }),n('D')],[],[n('G')]])
    const measures = converted(input).measures
    expect(measures.map((m) => m.events.length)).toEqual([2,0,1])
    expect(measures[0].events.map((e) => e.onsetQ)).toEqual([q(0),q(2)])
    expect(measures[0].durationQ).toEqual(q(3))
  })
  it.each([{ partId: 'missing', voiceId: '1' }, { partId: 'P1', voiceId: 'missing' }])('rejects missing selections', (selection) => {
    expect(convertScore(score([[n()]]), { ...options, selection }).status).toBe('invalid')
  })
  it('rejects a selected voice containing chords rather than dropping chord members', () => {
    const result = convertScore(score([[n(),n('E',0,4,{ chordOf: 'P1:m0:e0' })]]), options)
    expect(result.status).toBe('unsupported')
    expect(result.diagnostics[0].code).toBe('UNSUPPORTED_POLYPHONY')
    expect(result).not.toHaveProperty('value')
  })
  it('rejects overlaps even without chord markers', () => {
    const input = score([[n(),n()]])
    const part = input.parts[0], measure = part.measures[0]
    const overlapping = { ...input, parts: [{ ...part, measures: [{ ...measure, events: measure.events.map((e) => ({ ...e, onsetQ: q(0) })) }] }] }
    expect(convertScore(overlapping,options)).toMatchObject({ status: 'unsupported', diagnostics: [{ code: 'UNSUPPORTED_POLYPHONY' }] })
  })
  it('does not silently infer required display options', () => {
    for (const patch of [{ referenceTonicOctave: undefined }, { referenceTonicOctave: 4.5 }, { minorBasis: undefined }, { accidentalPolicy: 'guess' }]) {
      const result = convertScore(score([[n()]]), { ...options, ...patch } as unknown as ConversionOptions)
      expect(result.status).toBe('invalid')
      expect(result.diagnostics[0].code).toBe('INVALID_CONVERSION_OPTIONS')
    }
  })
  it('rejects incomplete ordinary measures while preserving explicit pickup measures', () => {
    const input = score([[n()]])
    const part = input.parts[0]
    const changed = { ...input, parts: [{ ...part, measures: part.measures.map((m) => ({ ...m, implicit: false, nominalDurationQ: q(4) })) }] }
    expect(convertScore(changed,options)).toMatchObject({ status: 'unsupported', diagnostics: [{ code: 'UNSUPPORTED_MEASURE_LENGTH' }] })
    expect(converted(input).measures[0].durationQ).toEqual(q(1))
  })
})
