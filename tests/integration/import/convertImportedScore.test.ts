import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import { converted, options } from '../../helpers/conversion'
import { fixtureFile, fixtureText } from '../../helpers/files'
import { attributes, backup, forward, note, parsed, parseText, scoreXml } from '../../helpers/scoreXml'
import { paginateScore } from '@/core/layout/paginateScore'

describe('real MusicXML through parser and conversion', () => {
  it.each(['c-major.musicxml','g-major.musicxml','a-minor.musicxml','accidentals.musicxml','basic-rhythm.musicxml'])('pagination preserves all conversion semantics for %s', (file) => {
    const result = converted(parsed(fixtureText(file)))
    const before = JSON.stringify(result)
    const pages = paginateScore(result)
    expect(pages.pages.flatMap((page) => page.measures.flatMap((bar) => bar.events.map((placed) => placed.event))))
      .toEqual(result.measures.flatMap((bar) => bar.events))
    expect(JSON.stringify(result)).toBe(before)
  })
  it.each(['c-major.musicxml','g-major.musicxml','a-minor.musicxml'])('converts independent scale fixture %s', (file) => {
    const result = converted(parsed(fixtureText(file)))
    expect(result.measures.flatMap((m) => m.events).map((e) => e.kind === 'note' ? [e.degree,e.alteration,e.octaveShift] : null))
      .toEqual([[1,0,0],[2,0,0],[3,0,0],[4,0,0],[5,0,0],[6,0,0],[7,0,0],[1,0,1]])
  })
  it('converts independent accidental fixture with cancellation and barline reset', () => {
    const events = converted(parsed(fixtureText('accidentals.musicxml'))).measures.flatMap((m) => m.events)
    expect(events.map((e) => e.kind === 'note' ? [e.degree,e.alteration,e.displayAccidental] : null)).toEqual([
      [1,1,'sharp'],[2,-1,'flat'],[1,0,'natural'],[4,1,'sharp'],[4,1,'sharp'],[4,0,'natural'],[7,-1,'flat'],[7,0,'natural'],
    ])
  })
  it('preserves all 14 rhythm fixture events and source duration/onset exactly', () => {
    const input = parsed(fixtureText('basic-rhythm.musicxml'))
    const result = converted(input)
    const events = result.measures.flatMap((m) => m.events)
    expect(events).toHaveLength(14)
    expect(events.map((e) => [e.onsetQ,e.durationQ,e.source])).toEqual(input.parts[0].measures.flatMap((m) => m.events).map((e) => [e.onsetQ,e.durationQ,e.source]))
    expect(events.filter((e) => e.kind === 'rest')).toHaveLength(2)
    expect(events[11].rhythm).toMatchObject({ baseType: 'quarter', augmentationDots: 1 })
  })
  it('converts all three import formats to identical JianpuDocument data', async () => {
    const results = []
    for (const file of ['c-major.musicxml','c-major.xml','c-major.mxl']) {
      const imported = await readScoreFile(fixtureFile(file))
      expect(imported.status).toBe('ok')
      if (imported.status !== 'ok') throw new Error(imported.error.message)
      const parsedResult = parseMusicXml(imported.value.document)
      expect(parsedResult.status).toBe('ok')
      if (parsedResult.status === 'ok') results.push(converted(parsedResult.value))
    }
    expect(results[1]).toEqual(results[0]); expect(results[2]).toEqual(results[0])
  })
  it('handles backup and forward before filtering voice, retaining gaps in the target', () => {
    const body = `${attributes()}${note()}${forward(4)}${note('D')}${backup(12)}${note('E',16,'2').replace('<type>quarter</type>','<type>whole</type>')}`
    const events = converted(parsed(scoreXml(`<measure number="1">${body}</measure>`))).measures[0].events
    expect(events.map((e) => [e.kind === 'note' ? e.degree : 0,e.onsetQ])).toEqual([[1,{ numerator: 0, denominator: 1 }],[2,{ numerator: 2, denominator: 1 }]])
  })
  it('resolves mid-measure modulation and resets accidentals even after a change back', () => {
    const sharpF = note('F').replace('<octave>', '<alter>1</alter><octave>')
    const keyG = '<attributes><key><fifths>1</fifths><mode>major</mode></key></attributes>'
    const keyC = '<attributes><key><fifths>0</fifths><mode>major</mode></key></attributes>'
    const input = parsed(scoreXml(`<measure number="1">${attributes()}${sharpF}${keyG}${sharpF}${keyC}${sharpF}${note('F')}</measure>`))
    const events = converted(input).measures[0].events
    expect(events.map((e) => e.kind === 'note' ? [e.degree,e.octaveShift,e.alteration,e.displayAccidental] : null)).toEqual([[4,0,1,'sharp'],[7,-1,0,null],[4,0,1,'sharp'],[4,0,0,'natural']])
  })
})

const tiedNote = (ties: string, step = 'C') => note(step,4,'1',ties)
const snippet = (body: string) => scoreXml(`<measure number="0" implicit="yes">${attributes()}${body}</measure>`)
describe('MusicXML tie sound vs notation', () => {
  it.each(['sound','notation','both'])('supports %s tie endpoints', (kind) => {
    const marks = (type: string) => `${kind !== 'notation' ? `<tie type="${type}"/>` : ''}${kind !== 'sound' ? `<notations><tied type="${type}"/></notations>` : ''}`
    const result = converted(parsed(snippet(tiedNote(marks('start')) + tiedNote(marks('stop')))))
    expect(result.ties).toEqual([{ fromEventId: 'P1:m0:e0', toEventId: 'P1:m0:e1' }])
  })
  it('does not silently choose one side of conflicting sound and notation ties', () => {
    const input = parsed(snippet(tiedNote('<tie type="start"/><notations><tied type="stop"/></notations>') + tiedNote('<tie type="stop"/>')))
    const result = convertScore(input,options)
    expect(result).toMatchObject({ status: 'unsupported', diagnostics: [{ code: 'CONFLICTING_TIES' }] })
    expect(result).not.toHaveProperty('value')
  })
  it.each([
    '<tie type="start" time-only="1"/>',
    '<notations><tied type="let-ring"/></notations>',
    '<notations><tied type="continue"/></notations>',
  ])('reports unsupported conditional/graphical tie variants', (markup) => {
    expect(parseText(snippet(tiedNote(markup)))).toMatchObject({ status: 'unsupported', diagnostics: [{ code: 'UNSUPPORTED_TIE' }] })
  })
  it('retains sound and notation separately and continues warning about slurs', () => {
    const result = parseText(snippet(tiedNote('<tie type="start"/><notations><tied type="start"/><slur type="start"/></notations>')))
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value.parts[0].measures[0].events[0]).toMatchObject({ ties: ['start'], notationTies: ['start'] })
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'IGNORED_NOTATION' }))
  })
  it('rejects ties on rests instead of losing them', () => {
    const rest = '<note><rest/><duration>4</duration><type>quarter</type><tie type="start"/></note>'
    expect(parseText(snippet(rest))).toMatchObject({ status: 'invalid', diagnostics: [{ code: 'INVALID_TIE' }] })
  })
})
