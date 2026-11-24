import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseXmlDocument } from '@/adapters/import/parseXmlDocument'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import { options } from '../../helpers/conversion'
import { attributes, parseText, scoreXml } from '../../helpers/scoreXml'

const external = (file: string) => parseMusicXml(parseXmlDocument(
  readFileSync(resolve('tests/fixtures/compatibility/originals', file), 'utf8'),
).document)
const q = (numerator: number, denominator = 1) => ({ numerator, denominator })

describe('defects demonstrated by original scorewriter exports', () => {
  it('recognizes Sibelius whole-measure rest glyphs without changing sounding duration', () => {
    const parsed = external('sibelius-timesignatures.musicxml')
    expect(parsed.status).toBe('ok')
    if (parsed.status !== 'ok') throw new Error(JSON.stringify(parsed.diagnostics))
    // Independently transcribed from the supplied Sibelius PDF, one full-bar rest per meter.
    const lengths = [q(2),q(4),q(4),q(6),q(3),q(3,2),q(4),q(4),q(5),q(5,2),q(6),q(3),q(7,2),q(9,2),q(6),q(126),q(1,16)]
    expect(parsed.value.parts[0].measures.map(m => m.events[0].durationQ)).toEqual(lengths)
    const result = convertScore(parsed.value, options)
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') throw new Error(JSON.stringify(result.diagnostics))
    expect(result.value.measures.map(m => m.events.map(e => [e.kind,e.onsetQ,e.durationQ])))
      .toEqual(lengths.map(length => [['rest', q(0), length]]))
    expect(parsed.diagnostics).toContainEqual(expect.objectContaining({ code: 'INFERRED_MEASURE_REST', severity: 'warning' }))
  })

  it('diagnoses Finale fractional beats as unsupported, not a corrupt MusicXML file', () => {
    const result = external('finale-timesignatures.musicxml')
    expect(result.status).toBe('unsupported')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_BEATS', source: expect.objectContaining({ measureNumber: '6' }) }))
    expect(result).not.toHaveProperty('value')
  })

  it.each([
    ['explicit no', '<rest measure="no"/>', 'whole', '', ''],
    ['partial measure', '<rest/>', 'whole', '', '<forward><duration>8</duration></forward>'],
    ['ordinary wrong type', '<rest/>', 'quarter', '', ''],
    ['implicit pickup', '<rest/>', 'whole', ' implicit="yes"', ''],
  ])('does not infer a full rest for %s', (_name, rest, type, implicit, tail) => {
    const attrs = attributes().replace('<beats>4</beats>', '<beats>2</beats>')
    const result = parseText(scoreXml(`<measure number="1"${implicit}>${attrs}<note>${rest}<duration>8</duration><type>${type}</type></note>${tail}</measure>`))
    // Forward past the declared meter is itself invalid; no inferred-rest diagnostic is allowed.
    expect(result.diagnostics.some(d => d.code === 'INFERRED_MEASURE_REST')).toBe(false)
    if (result.status === 'ok') expect(result.value.parts[0].measures[0].events[0]).toMatchObject({ measureRest: false, durationQ: q(2) })
  })

  it('does not reinterpret mismatched partial rests in a multi-event voice', () => {
    const rest='<note><rest/><duration>8</duration><type>whole</type></note>'
    const parsed=parseText(scoreXml(`<measure number="1">${attributes()}${rest}${rest}</measure>`))
    expect(parsed.status).toBe('ok')
    if(parsed.status!=='ok') throw new Error('Unexpected parse failure')
    expect(parsed.value.parts[0].measures[0].events.every(e=>e.kind==='rest' && !e.measureRest)).toBe(true)
    expect(convertScore(parsed.value,options)).toMatchObject({status:'unsupported',diagnostics:[expect.objectContaining({code:'UNSUPPORTED_NOTATED_DURATION'})]})
  })

  it('does not infer a missing meter from the rest glyph', () => {
    const attrs=attributes().replace('<time><beats>4</beats><beat-type>4</beat-type></time>','')
    const parsed=parseText(scoreXml(`<measure number="1">${attrs}<note><rest/><duration>8</duration><type>whole</type></note></measure>`))
    expect(parsed.status).toBe('ok')
    if(parsed.status==='ok') expect(parsed.value.parts[0].measures[0].events[0]).toMatchObject({measureRest:false})
    expect(parsed.diagnostics.some(d=>d.code==='INFERRED_MEASURE_REST')).toBe(false)
  })
})
