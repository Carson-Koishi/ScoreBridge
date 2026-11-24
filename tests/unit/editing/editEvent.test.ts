// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { editEvent } from '@/core/editing/editEvent'
import { convertScore } from '@/core/conversion/convertScore'
import { n, options, score } from '../../helpers/conversion'
import { rational as q } from '@/core/model/rational'
import { writtenDuration } from '@/core/editing/writtenDuration'

describe('score editing commands', () => {
  it.each([['whole',4,1],['half',2,1],['quarter',1,1],['eighth',1,2],['16th',1,4],['32nd',1,8],['64th',1,16]] as const)('preserves exact %s durations with zero/single/double dots', (type,num,den) => {
    expect(writtenDuration(type,0)).toEqual(q(num,den))
    expect(writtenDuration(type,1)).toEqual(q(num*3,den*2))
    expect(writtenDuration(type,2)).toEqual(q(num*7,den*4))
  })
  it('rejects invalid rhythm and does not change the source', () => {
    const input = score([[n()]])
    for (const patch of [{ kind: 'rhythm',type: 'bad',dots: 0 },{ kind: 'rhythm',type: 'quarter',dots: 3 }] as const) {
      expect(editEvent(input,options.selection,'P1:m0:e0',patch).status).toBe('invalid')
    }
    expect(input.parts[0].measures[0].durationQ).toEqual(q(1))
  })
  it('preserves a pre-existing gap while shortening and permits rest rhythm editing', () => {
    const input = score([[n(),{ ...n(),kind: 'rest' as const,measureRest: false }]])
    const part = input.parts[0], measure = part.measures[0]
    const withGap = { ...input,parts: [{ ...part,measures: [{ ...measure,durationQ: q(3),events: [measure.events[0],{ ...measure.events[1],onsetQ: q(2) }] }] }] }
    const result = editEvent(withGap,options.selection,'P1:m0:e0',{ kind: 'rhythm',type: 'eighth',dots: 0 })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') {
      expect(result.value.parts[0].measures[0].events[1].onsetQ).toEqual(q(3,2))
      const rest = editEvent(result.value,options.selection,'P1:m0:e1',{ kind: 'rhythm',type: 'half',dots: 0 })
      expect(rest.status).toBe('ok')
      if (rest.status === 'ok') expect(rest.value.parts[0].measures[0].durationQ).toEqual(q(7,2))
    }
  })
  it('rejects reflow across an in-measure attribute boundary', () => {
    const input = score([[n(),n('D')]])
    const part = input.parts[0], measure = part.measures[0]
    const changed = { ...input,parts: [{ ...part,measures: [{ ...measure,attributeChanges: [{ onsetQ: q(1),source: measure.events[0].source,patch: { keys: { '*': { fifths: 1,mode: 'major' } } } }] }] }] }
    expect(editEvent(changed,options.selection,'P1:m0:e0',{ kind: 'rhythm',type: 'half',dots: 0 })).toMatchObject({ status: 'unsupported',diagnostics: [{ code: 'UNSUPPORTED_REFLOW' }] })
  })
  it('changes a pitch and octave without modifying the original score or source identity', () => {
    const input = score([[n(),n('D')]])
    const before = JSON.stringify(input)
    const result = editEvent(input,options.selection,'P1:m0:e0',{ kind: 'pitch', pitch: { step: 'F', alter: 1, octave: 5 } })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value.parts[0].measures[0].events[0]).toMatchObject({ id: 'P1:m0:e0', pitch: { step: 'F',alter: 1,octave: 5 }, onsetQ: q(0),durationQ: q(1) })
    expect(JSON.stringify(input)).toBe(before)
  })
  it('changes rhythm exactly and shifts only subsequent events in the same measure', () => {
    const input = score([[n(),n('D'),n('E')],[n('G')]])
    const result = editEvent(input,options.selection,'P1:m0:e0',{ kind: 'rhythm', type: 'half', dots: 1 })
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    const bar = result.value.parts[0].measures[0]
    expect(bar.events.map((e) => e.onsetQ)).toEqual([q(0),q(3),q(4)])
    expect(bar.events[0]).toMatchObject({ durationQ: q(3),sourceDuration: q(12),written: { type: 'half',dots: 1 } })
    expect(bar.durationQ).toEqual(q(5))
    expect(result.value.parts[0].measures[1]).toEqual(input.parts[0].measures[1])
    expect(bar.implicit).toBe(true)
  })
  it('updates an entire tied pitch group as one edit', () => {
    const input = score([[n('C',0,4,{ ties: ['start'] })],[n('C',0,4,{ ties: ['stop'] }),n('E')]])
    const result = editEvent(input,options.selection,'P1:m1:e0',{ kind: 'pitch',pitch: { step: 'D',alter: -1,octave: 3 } })
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value.parts[0].measures.map((m) => m.events[0])).toMatchObject([{ pitch: { step: 'D',alter: -1,octave: 3 } },{ pitch: { step: 'D',alter: -1,octave: 3 } }])
  })
  it('rejects edits to missing/unselected events and invalid pitches', () => {
    for (const [id,pitch] of [['missing',{ step: 'C',alter: 0,octave: 4 }],['P1:m0:e0',{ step: 'C',alter: 0,octave: 10 }]] as const) {
      expect(editEvent(score([[n()]]),options.selection,id,{ kind: 'pitch',pitch }).status).toBe('invalid')
    }
  })
  it('does not shift other voices when a shared measure cannot be safely reflowed', () => {
    const input = score([[n(),n('E',0,4,{ voiceId: '2' })]])
    expect(editEvent(input,options.selection,'P1:m0:e0',{ kind: 'rhythm',type: 'half',dots: 0 })).toMatchObject({ status: 'unsupported',diagnostics: [{ code: 'UNSUPPORTED_REFLOW' }] })
  })
  it('retains strict conversion but allows explicit editor previews with meter diagnostics', () => {
    const input = score([[n(),n('D'),n('E')]])
    const part = input.parts[0]
    const full = { ...input,parts: [{ ...part,measures: part.measures.map((m) => ({ ...m,implicit: false,nominalDurationQ: q(4) })) }] }
    expect(convertScore(full,options).status).toBe('unsupported')
    const preview = convertScore(full,options,{ allowIncompleteMeasures: true })
    expect(preview.status).toBe('ok')
    expect(preview.diagnostics).toContainEqual(expect.objectContaining({ code: 'MEASURE_LENGTH_MISMATCH',severity: 'warning' }))
    if (preview.status === 'ok') expect(preview.value.measures[0]).toMatchObject({ implicit: false,durationQ: q(3),nominalDurationQ: q(4) })
  })
})
