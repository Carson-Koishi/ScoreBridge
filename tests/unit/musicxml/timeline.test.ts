import { describe, expect, it } from 'vitest'
import { selectVoice } from '@/core/model/selectVoice'
import { attributes, backup, forward, note, parsed, parseText, q, scoreXml } from '../../helpers/scoreXml'

describe('score-position timeline before voice selection', () => {
  const multi = () => scoreXml(`<measure number="1">${attributes()}${note('C', 8)}${note('D', 8)}${backup(16)}${note('E', 4, '2')}${forward(4, '2')}${note('F', 8, '2')}</measure><measure number="2">${note('G', 16)}</measure>`)

  it('does not serialize voices or sum their durations into the bar length', () => {
    const part = parsed(multi()).parts[0]
    expect(part.voiceIds).toEqual(['1', '2'])
    expect(part.measures[0].events.map((e) => [e.voiceId, e.onsetQ, e.durationQ])).toEqual([
      ['1', q(0), q(2)], ['2', q(0), q(1)], ['1', q(2), q(2)], ['2', q(2), q(2)],
    ])
    expect(part.measures[0].durationQ).toEqual(q(4))
    expect(part.measures[1].events[0].onsetQ).toEqual(q(0))
    expect(part.measures[0].cursorMoves.map((move) => [move.kind, move.fromQ, move.toQ])).toEqual([
      ['backup', q(4), q(0)], ['forward', q(1), q(2)],
    ])
  })

  it('selects by part and voice after timing, retaining gaps and empty bars', () => {
    const score = parsed(multi())
    const snapshot = JSON.stringify(score)
    const selected = selectVoice(score, { partId: 'P1', voiceId: '2' })
    expect(selected.status).toBe('ok')
    if (selected.status !== 'ok') return
    expect(selected.value.measures[0].events.map((e) => e.onsetQ)).toEqual([q(0), q(2)])
    expect(selected.value.measures[0].events).toHaveLength(2)
    expect(selected.value.measures[1].events).toEqual([])
    expect(selected.value.measures[1].durationQ).toEqual(q(4))
    expect(JSON.stringify(score)).toBe(snapshot)
  })

  it('anchors every chord member to the first note and advances only once', () => {
    const score = parsed(scoreXml(`<measure number="1">${attributes()}${note('C', 8)}${note('E', 4, '1', '<chord/>')}${note('G', 4, '1', '<chord/>')}${note('D', 8)}</measure>`))
    const events = score.parts[0].measures[0].events
    expect(events.map((e) => e.onsetQ)).toEqual([q(0), q(0), q(0), q(2)])
    expect(events.map((e) => e.kind === 'note' ? e.chordOf : null)).toEqual([null, events[0].id, events[0].id, null])
    const result = selectVoice(score, { partId: 'P1', voiceId: '1' })
    if (result.status !== 'ok') throw new Error('selection failed')
    expect(result.value.measures[0].events).toHaveLength(4)
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'VOICE_NOT_MONOPHONIC' }))
  })

  it('retains cross-staff chord tones in the same voice', () => {
    const events = parsed(scoreXml(`<measure number="1">${attributes('<staves>2</staves>')}${note('C', 4)}${note('E', 4, '1', '<chord/>', 2)}</measure>`)).parts[0].measures[0].events
    expect(events.map((e) => [e.staff, e.onsetQ])).toEqual([[1, q(0)], [2, q(0)]])
  })

  it('uses maximum visited time, not the final cursor, as measure extent', () => {
    const measure = parsed(scoreXml(`<measure number="1">${attributes()}${note('C', 16)}${backup(16)}${note('D', 4, '2')}</measure>`)).parts[0].measures[0]
    expect(measure.durationQ).toEqual(q(4))
  })

  it('does not invent rests for an initial or trailing forward gap', () => {
    const measure = parsed(scoreXml(`<measure number="1">${attributes()}${forward(4)}${note()}${forward(8)}</measure>`)).parts[0].measures[0]
    expect(measure.events).toHaveLength(1)
    expect(measure.events[0].onsetQ).toEqual(q(1))
    expect(measure.durationQ).toEqual(q(4))
  })

  it.each([
    [backup(4), 'BACKUP_BEFORE_MEASURE'],
    [forward(20), 'FORWARD_OUT_OF_MEASURE'],
    [note('C', 4, '1', '<chord/>'), 'INVALID_CHORD'],
    [note() + backup(4) + note('E', 4, '1', '<chord/>'), 'INVALID_CHORD'],
    [note() + note('E', 4, '2', '<chord/>'), 'INVALID_CHORD'],
    [note() + note('E', 8, '1', '<chord/>'), 'INVALID_CHORD'],
    [note('C', 0), 'INVALID_DURATION'],
    [backup(-1), 'INVALID_DURATION'],
    [forward(0), 'INVALID_DURATION'],
  ])('rejects invalid cursor/chord input (%s)', (body, code) => {
    const result = parseText(scoreXml(`<measure number="intro">${attributes()}${body}</measure>`))
    expect(result.status).toBe('invalid')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, source: expect.objectContaining({ partId: 'P1', measureIndex: 0, measureNumber: 'intro' }) }))
    expect(result).not.toHaveProperty('value')
  })

  it('does not silently select a missing voice', () => {
    const score = parsed(multi())
    expect(selectVoice(score, { partId: 'P1', voiceId: '9' })).toMatchObject({ status: 'invalid', diagnostics: [expect.objectContaining({ code: 'VOICE_NOT_FOUND' })] })
    expect(selectVoice(score, { partId: 'unknown', voiceId: '1' }).status).toBe('invalid')
  })
})
