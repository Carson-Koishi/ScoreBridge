import { describe, expect, it } from 'vitest'
import { attributes, backup, note, parsed, parseText, q, scoreXml } from '../../helpers/scoreXml'

describe('attributes in score order', () => {
  it('inherits attributes and applies boundary divisions changes to later durations', () => {
    const score = parsed(scoreXml(`<measure number="0" implicit="yes">${attributes()}${note()}</measure><measure number="A"><attributes><divisions>8</divisions><key><fifths>1</fifths><mode>major</mode></key><time><beats>3</beats><beat-type>4</beat-type></time></attributes>${note('F', 8)}</measure><measure number="A">${note('G', 8)}</measure>`))
    const [a, b, c] = score.parts[0].measures
    expect(a.implicit).toBe(true)
    expect(a.attributes.keys['*']).toEqual({ fifths: 0, mode: 'major' })
    expect(b.attributes.divisions).toEqual(q(8))
    expect(b.attributes.clefs['1']).toEqual({ sign: 'G', line: 2, octaveChange: 0 })
    expect(c.attributes.keys['*']).toEqual({ fifths: 1, mode: 'major' })
    expect(c.nominalDurationQ).toEqual(q(3))
    expect(c.events[0].durationQ).toEqual(q(1))
    expect(b.id).not.toBe(c.id)
  })

  it('does not apply a future key/clef to a voice reached after backup', () => {
    const change = '<attributes><key><fifths>1</fifths><mode>major</mode></key><clef><sign>F</sign><line>4</line><clef-octave-change>-1</clef-octave-change></clef></attributes>'
    const score = parsed(scoreXml(`<measure number="1">${attributes()}${note('C', 8)}${change}${note('D', 8)}${backup(16)}${note('E', 8, '2')}${note('F', 8, '2')}</measure><measure number="2">${note()}</measure>`))
    const events = score.parts[0].measures[0].events
    expect(events.map((event) => event.attributes.keys['*'].fifths)).toEqual([0, 0, 1, 1])
    expect(events.map((event) => event.attributes.clefs['1'].sign)).toEqual(['G', 'G', 'F', 'F'])
    expect(score.parts[0].measures[1].attributes.keys['*'].fifths).toBe(1)
    expect(events[3].kind === 'note' && events[3].pitch.octave).toBe(4)
  })

  it('keeps staff-specific keys, meters and clefs separately', () => {
    const attrs = '<attributes><divisions>4</divisions><key><fifths>0</fifths></key><key number="2"><fifths>-2</fifths><mode>minor</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><time number="2"><beats>6</beats><beat-type>8</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>'
    const measure = parsed(scoreXml(`<measure number="1">${attrs}${note()}</measure>`)).parts[0].measures[0]
    expect(measure.attributes.keys).toEqual({ '*': { fifths: 0, mode: 'unknown' }, '2': { fifths: -2, mode: 'minor' } })
    expect(measure.attributes.times['2']).toMatchObject({ groups: [{ beats: [6], beatType: 8 }] })
    expect(measure.attributes.clefs['2'].sign).toBe('F')
  })

  it('preserves additive and composite meters and computes their nominal durations', () => {
    const time = '<time><beats>3+2</beats><beat-type>8</beat-type><beats>1</beats><beat-type>4</beat-type></time>'
    const measure = parsed(scoreXml(`<measure number="1"><attributes><divisions>4</divisions>${time}</attributes>${note()}</measure>`)).parts[0].measures[0]
    expect(measure.nominalDurationQ).toEqual(q(7, 2))
    expect(measure.attributes.times['*']).toEqual({ kind: 'metered', groups: [{ beats: [3, 2], beatType: 8 }, { beats: [1], beatType: 4 }], symbol: null })
  })

  it('retains missing key/time/clef instead of guessing C major, 4/4 or treble', () => {
    const measure = parsed(scoreXml(`<measure number="1"><attributes><divisions>4</divisions></attributes>${note()}</measure>`)).parts[0].measures[0]
    expect(measure.attributes.keys).toEqual({})
    expect(measure.attributes.times).toEqual({})
    expect(measure.attributes.clefs).toEqual({})
    expect(measure.nominalDurationQ).toBeNull()
  })

  it('supports unmetered measures without manufacturing a length', () => {
    const measure = parsed(scoreXml(`<measure number="1"><attributes><divisions>4</divisions><time><senza-misura/></time></attributes>${note()}</measure>`)).parts[0].measures[0]
    expect(measure.attributes.times['*']).toEqual({ kind: 'unmetered' })
    expect(measure.nominalDurationQ).toBeNull()
  })

  it('uses an effective staff meter instead of a fully overridden all-staves meter', () => {
    const attrs = '<attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><time number="1"><beats>3</beats><beat-type>4</beat-type></time></attributes>'
    const measure = parsed(scoreXml(`<measure number="1">${attrs}${note()}</measure>`)).parts[0].measures[0]
    expect(measure.nominalDurationQ).toEqual(q(3))
  })

  it('keeps nominal duration unknown if any declared staff has no effective meter', () => {
    const attrs = '<attributes><divisions>4</divisions><time number="2"><beats>3</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>'
    const measure = parsed(scoreXml(`<measure number="1">${attrs}${note()}</measure>`)).parts[0].measures[0]
    expect(measure.nominalDurationQ).toBeNull()
  })

  it.each([
    ['<divisions>8</divisions>', 'UNSUPPORTED_DIVISIONS_CHANGE'],
    ['<time><beats>3</beats><beat-type>4</beat-type></time>', 'UNSUPPORTED_TIME_CHANGE'],
  ])('rejects unsupported in-measure unit/meter changes explicitly', (change, code) => {
    const result = parseText(scoreXml(`<measure number="1">${attributes()}${note()}<attributes>${change}</attributes>${note()}</measure>`))
    expect(result.status).toBe('unsupported')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code }))
  })

  it('rejects conflicting attribute values at the same musical position', () => {
    const result = parseText(scoreXml(`<measure number="1">${attributes()}${note()}${backup(4)}<attributes><key><fifths>2</fifths></key></attributes>${note('D', 4, '2')}</measure>`))
    expect(result).toMatchObject({ status: 'invalid', diagnostics: [expect.objectContaining({ code: 'CONFLICTING_ATTRIBUTES' })] })
  })

  it('combines all-staves and staff-specific values at the same onset independently of XML order', () => {
    const scoped = '<attributes><key number="2"><fifths>-2</fifths></key></attributes>'
    const general = '<attributes><divisions>4</divisions><key><fifths>0</fifths></key><staves>2</staves></attributes>'
    const first = parsed(scoreXml(`<measure number="1">${scoped}${general}${note()}</measure>`))
    const second = parsed(scoreXml(`<measure number="1">${general}${scoped}${note()}</measure>`))
    expect(first.parts[0].measures[0].attributes.keys).toEqual({ '*': { fifths: 0, mode: 'unknown' }, '2': { fifths: -2, mode: 'unknown' } })
    expect(first.parts[0].measures[0].attributes.keys).toEqual(second.parts[0].measures[0].attributes.keys)
  })

  it('replaces earlier staff overrides when a later all-staves key applies', () => {
    const opening = '<attributes><divisions>4</divisions><key number="2"><fifths>-2</fifths></key><staves>2</staves></attributes>'
    const later = '<attributes><key><fifths>1</fifths></key></attributes>'
    const measure = parsed(scoreXml(`<measure number="1">${opening}${note()}${later}${note('E')}</measure>`)).parts[0].measures[0]
    expect(measure.events[0].attributes.keys).toEqual({ '2': { fifths: -2, mode: 'unknown' } })
    expect(measure.events[1].attributes.keys).toEqual({ '*': { fifths: 1, mode: 'unknown' } })
  })
})
