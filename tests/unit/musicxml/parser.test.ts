import { describe, expect, it } from 'vitest'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { selectVoice } from '@/core/model/selectVoice'
import manifest from '../../fixtures/musicxml/expected.json'
import { fixtureText } from '../../helpers/files'
import { attributes, note, parsed, parseText, q, scoreXml } from '../../helpers/scoreXml'

describe('MusicXML to ScoreDocument', () => {
  it.each(manifest.fixtures)('preserves independent fixture pitch and rhythm expectations: $file', (fixture) => {
    const score = parsed(fixtureText(fixture.file))
    expect(score.schemaVersion).toBe(1)
    expect(score.parts[0].measures).toHaveLength(fixture.measures.length)
    score.parts[0].measures.forEach((measure, index) => {
      expect(measure.attributes.keys['*']).toEqual({ fifths: fixture.fifths, mode: fixture.mode })
      expect(measure.durationQ).toEqual(q(4))
      expect(measure.events).toHaveLength(fixture.measures[index].length)
      measure.events.forEach((event, j) => {
        const [spelling, , durationQ, type, dots, accidental] = fixture.measures[index][j]
        const [num, den = '1'] = String(durationQ).split('/')
        expect(event.durationQ).toEqual(q(Number(num), Number(den)))
        expect(event.written).toEqual({ type, dots })
        if (spelling === 'rest') expect(event.kind).toBe('rest')
        else {
          expect(event.kind).toBe('note')
          if (event.kind !== 'note') throw new Error('expected pitched note')
          const match = /^([A-G])([#b]?)(\d)$/.exec(String(spelling))!
          expect(event.pitch).toEqual({ step: match[1], alter: match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0, octave: Number(match[3]) })
          expect(event.accidental).toBe(accidental)
        }
      })
    })
  })

  it('retains fractional duration/divisions and optional written type', () => {
    const xml = scoreXml(`<measure number="1"><attributes><divisions>1.5</divisions></attributes><note><pitch><step>F</step><alter>0.5</alter><octave>4</octave></pitch><duration>0.75</duration></note></measure>`)
    const event = parsed(xml).parts[0].measures[0].events[0]
    expect(event).toMatchObject({ voiceId: '1', staff: 1, durationQ: q(1, 2), sourceDuration: q(3, 4), divisions: q(3, 2), written: { type: null, dots: 0 }, pitch: { step: 'F', alter: 0.5, octave: 4 } })
  })

  it('preserves dots and sounding ties without merging note events', () => {
    const body = '<note><pitch><step>C</step><octave>4</octave></pitch><duration>7</duration><tie type="stop"/><tie type="start"/><type>quarter</type><dot/><dot/></note>'
    const event = parsed(scoreXml(`<measure number="1">${attributes()}${body}</measure>`)).parts[0].measures[0].events[0]
    expect(event).toMatchObject({ durationQ: q(7, 4), written: { type: 'quarter', dots: 2 }, ties: ['stop', 'start'] })
  })

  it('retains both parts, isolates inheritance and scopes voice selection by part', () => {
    const xml = `<score-partwise><part-list><score-part id="P1"><part-name>Flute</part-name></score-part><score-part id="P2"><part-name>Cello</part-name></score-part></part-list><part id="P1"><measure number="1">${attributes()}${note()}</measure></part><part id="P2"><measure number="1"><attributes><divisions>8</divisions></attributes>${note('D', 8)}</measure></part></score-partwise>`
    const score = parsed(xml)
    expect(score.parts.map((p) => p.name)).toEqual(['Flute', 'Cello'])
    expect(score.parts[1].measures[0].attributes.keys).toEqual({})
    const selected = selectVoice(score, { partId: 'P2', voiceId: '1' })
    if (selected.status !== 'ok') throw new Error('selection failed')
    expect(selected.value.measures[0].events[0]).toMatchObject({ kind: 'note', pitch: { step: 'D' }, durationQ: q(1) })
  })

  it('supports namespace-qualified element names without confusing nested metadata', () => {
    const xml = scoreXml(`<measure number="x">${attributes()}${note()}</measure>`).replace('<score-partwise ', '<score-partwise xmlns="http://www.musicxml.org/ns/musicxml" ')
    expect(parsed(xml).parts[0].measures[0].events).toHaveLength(1)
  })

  it('leaves the DOM unchanged and returns deterministic serializable models', () => {
    const document = new DOMParser().parseFromString(fixtureText(), 'application/xml')
    const before = new XMLSerializer().serializeToString(document)
    expect(parseMusicXml(document)).toEqual(parseMusicXml(document))
    expect(new XMLSerializer().serializeToString(document)).toBe(before)
    const result = parseMusicXml(document)
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  })

  it.each([
    ['<score-partwise>', 'INVALID_XML'],
    ['<score-timewise/>', 'UNSUPPORTED_ROOT'],
    [scoreXml(`<measure number="1">${note()}</measure>`), 'MISSING_DIVISIONS'],
    [scoreXml(`<measure number="1">${attributes()}${note().replace('<step>C</step>', '<step>H</step>')}</measure>`), 'INVALID_PITCH'],
    [scoreXml(`<measure number="1">${attributes()}${note().replace('<duration>4</duration>', '')}</measure>`), 'INVALID_DURATION'],
    [scoreXml(`<measure number="1">${attributes()}${note().replace('<duration>4</duration>', '<duration>no</duration>')}</measure>`), 'INVALID_DURATION'],
    [scoreXml(`<measure number="1">${attributes()}${note('C', 4, '1', '<grace/>')}</measure>`), 'UNSUPPORTED_GRACE'],
    [scoreXml(`<measure number="1">${attributes('<transpose><chromatic>2</chromatic></transpose>')}${note()}</measure>`), 'UNSUPPORTED_TRANSPOSITION'],
  ])('rejects malformed or unsupported input without partial success (%s)', (xml, code) => {
    const result = parseText(xml)
    expect(result.status).not.toBe('ok')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code }))
    expect(result).not.toHaveProperty('value')
  })

  it('enforces a total note/rest count across voices and parts', () => {
    const document = new DOMParser().parseFromString(fixtureText(), 'application/xml')
    expect(parseMusicXml(document, { maxEvents: 2 })).toMatchObject({ status: 'invalid', diagnostics: [expect.objectContaining({ code: 'EVENT_LIMIT_EXCEEDED' })] })
  })
})
