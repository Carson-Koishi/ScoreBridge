import { describe, expect, it } from 'vitest'
import { attributes, backup, forward, note, parsed, parseText, q, scoreXml } from '../../helpers/scoreXml'
import { convertScore } from '@/core/conversion/convertScore'
import { options } from '../../helpers/conversion'

describe('Parser diagnostics and timing boundaries', () => {
  it('keeps a nonzero chord onset when the preceding voice has already advanced time', () => {
    const measure = parsed(scoreXml(`<measure number="1">${attributes()}${note('D')}${note('C', 8)}${note('E', 4, '1', '<chord/>')}${note('G', 4)}</measure>`)).parts[0].measures[0]
    expect(measure.events.map((e) => e.onsetQ)).toEqual([q(0), q(1), q(1), q(3)])
    expect(measure.durationQ).toEqual(q(4))
  })

  it('uses the same global cursor through repeated, interleaved voice switches', () => {
    const measure = parsed(scoreXml(`<measure number="1">${attributes()}${note('C')}${backup(4)}${note('E', 8, '2')}${backup(4)}${note('D', 4, '1')}${forward(4, '1')}${note('F', 4, '1')}</measure>`)).parts[0].measures[0]
    expect(measure.events.map((e) => [e.voiceId, e.onsetQ])).toEqual([['1', q(0)], ['2', q(0)], ['1', q(1)], ['1', q(3)]])
    expect(measure.durationQ).toEqual(q(4))
  })

  it('does not apply a key signature to pitch/alter or inherit a previous accidental', () => {
    const body = note('F').replace('<octave>', '<alter>1</alter><octave>') + note('F')
    const measure = parsed(scoreXml(`<measure number="1">${attributes().replace('<fifths>0</fifths>', '<fifths>1</fifths>')}${body}</measure>`)).parts[0].measures[0]
    expect(measure.events.map((e) => e.kind === 'note' ? e.pitch.alter : null)).toEqual([1, 0])
  })

  it('keeps performed duration distinct from a conflicting written type', () => {
    const event = parsed(scoreXml(`<measure number="1">${attributes()}${note('C', 8)}</measure>`)).parts[0].measures[0].events[0]
    expect(event.durationQ).toEqual(q(2))
    expect(event.written.type).toBe('quarter')
  })

  it('does not fill an implicit pickup and reports incomplete ordinary bars', () => {
    const pickup = parseText(scoreXml(`<measure number="0" implicit="yes">${attributes()}${note()}</measure>`))
    expect(pickup.status).toBe('ok')
    expect(pickup.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'MEASURE_LENGTH_MISMATCH' }))
    const ordinary = parseText(scoreXml(`<measure number="1">${attributes()}${note()}</measure>`))
    expect(ordinary.diagnostics).toContainEqual(expect.objectContaining({ code: 'MEASURE_LENGTH_MISMATCH' }))
  })

  it.each([
    [attributes().replace('<divisions>4</divisions>', '<divisions>0</divisions>') + note(), 'INVALID_DIVISIONS', 'invalid'],
    [attributes() + note().replace('<pitch><step>C</step><octave>4</octave></pitch>', '<unpitched><display-step>C</display-step><display-octave>4</display-octave></unpitched>'), 'UNSUPPORTED_UNPITCHED', 'unsupported'],
    [attributes().replace('<key><fifths>0</fifths><mode>major</mode></key>', '<key><key-step>C</key-step><key-alter>1</key-alter></key>') + note(), 'UNSUPPORTED_KEY', 'unsupported'],
    [attributes() + note() + backup(4) + '<attributes><divisions>8</divisions></attributes>' + note('E', 8, '2'), 'UNSUPPORTED_DIVISIONS_CHANGE', 'unsupported'],
    [attributes() + note() + '<backup><duration>4</duration><voice>2</voice></backup>', 'INVALID_BACKUP', 'invalid'],
    [attributes() + note('C', 4, '1', '', 2), 'INVALID_STAFF', 'invalid'],
    [attributes() + '<note><rest/><duration>4</duration></note>' + note('E', 4, '1', '<chord/>'), 'INVALID_CHORD', 'invalid'],
  ])('returns a structured diagnostic for unsupported/malformed content', (body, code, status) => {
    const result = parseText(scoreXml(`<measure number="1">${body}</measure>`))
    expect(result.status).toBe(status)
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code }))
    expect(result).not.toHaveProperty('value')
  })

  it('does not silently discard unmodeled notation', () => {
    const result = parseText(scoreXml(`<measure number="1">${attributes()}<direction><direction-type><words>Allegro</words></direction-type></direction>${note()}</measure>`))
    expect(result.status).toBe('ok')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'IGNORED_NOTATION', severity: 'warning' }))
  })

  it('preserves a sounding ratio in parsing but still refuses ungrouped tuplets in conversion', () => {
    // Same Phase 6 input: Phase 7 moves unsupported-group validation to conversion.
    const input = parsed(scoreXml(`<measure number="1">${attributes()}${note('C', 4, '1', '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>')}</measure>`))
    expect(input.parts[0].measures[0].events[0].timeModification).toEqual({ actualNotes: 3,normalNotes: 2,normalType: null,normalDots: 0 })
    expect(convertScore(input,options)).toMatchObject({ status: 'unsupported',diagnostics: [expect.objectContaining({ code: 'UNSUPPORTED_TUPLET_GROUP' })] })
  })
})
