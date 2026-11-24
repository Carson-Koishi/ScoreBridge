import { describe, expect, it } from 'vitest'
import { convertScore } from '@/core/conversion/convertScore'
import { editEvent } from '@/core/editing/editEvent'
import { createEditorStore } from '@/state/editorStore'
import { parsed, parseText, q } from '../../helpers/scoreXml'
import { options } from '../../helpers/conversion'
import { tupletXml } from '../../helpers/tuplets'
import { fixtureText } from '../../helpers/files'

function convert(xml: string) { return convertScore(parsed(xml), options) }
function ok(xml: string) {
  const result = convert(xml)
  expect(result.status, JSON.stringify(result.diagnostics)).toBe('ok')
  if (result.status !== 'ok') throw new Error('conversion failed')
  return result.value
}
describe('explicit single-level tuplets', () => {
  it.each([
    ['quarter',8,2,3,0], ['eighth',4,1,3,1], ['16th',2,1,6,2],
    ['32nd',1,1,12,3], ['64th',0.5,1,24,4],
  ] as const)('scales %s triplets without changing the written glyph', (type, duration, num, den, lines) => {
    const xml = tupletXml(3,2,type,duration).replace(/<time>.*?<\/time>/,'<time><beats>4</beats><beat-type>4</beat-type></time>').replace('<measure number="1">','<measure number="1" implicit="yes">')
    const event = ok(xml).measures[0].events[0]
    expect(event.durationQ).toEqual(q(num,den))
    expect(event.rhythm.underlines).toBe(lines)
  })
  it('keeps exact triplet onsets and written eighth-note glyphs', () => {
    const doc = ok(tupletXml())
    expect(doc.measures[0].durationQ).toEqual(q(1))
    expect(doc.measures[0].events.map(e => e.onsetQ)).toEqual([q(0),q(1,3),q(2,3)])
    expect(doc.measures[0].events.map(e => e.durationQ)).toEqual([q(1,3),q(1,3),q(1,3)])
    expect(doc.measures[0].events.map(e => e.rhythm.underlines)).toEqual([1,1,1])
    expect(doc.tuplets).toEqual([{ id: 'P1:m0:e0:tuplet', actualNotes: 3, normalNotes: 2, eventIds: ['P1:m0:e0','P1:m0:e1','P1:m0:e2'] }])
  })
  it('preserves sixteenth sextuplets, rests, and adjacent independent groups', () => {
    const xml = tupletXml(6,4,'16th',2,2).replace('<pitch><step>D</step><octave>5</octave></pitch>','<rest/>')
    const doc = ok(xml)
    expect(doc.tuplets).toHaveLength(2)
    expect(doc.measures[0].events).toHaveLength(12)
    expect(doc.measures[0].events[1]).toMatchObject({ kind: 'rest',digit: 0,durationQ: q(1,6),rhythm: { underlines: 2 } })
    expect(doc.measures[0].events[6].onsetQ).toEqual(q(1))
    expect(doc.measures[0].durationQ).toEqual(q(2))
  })
  it('accepts omitted normal-type and matching tuplet display details', () => {
    const xml = tupletXml().replaceAll('<normal-type>eighth</normal-type>','').replace('<tuplet type="start" number="1"/>','<tuplet type="start" number="1"><tuplet-actual><tuplet-number>3</tuplet-number><tuplet-type>eighth</tuplet-type></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number><tuplet-type>eighth</tuplet-type></tuplet-normal></tuplet>')
    expect(ok(xml).tuplets).toHaveLength(1)
  })
  it.each(['0','-1','1.5','NaN','9007199254740992'])('rejects invalid actual-notes %s in the parser', value => {
    expect(parseText(tupletXml().replace('<actual-notes>3</actual-notes>',`<actual-notes>${value}</actual-notes>`)).status).toBe('invalid')
  })
  it.each([
    ['missing markers', (x: string) => x.replaceAll(/<notations>.*?<\/notations>/g,''), 'UNSUPPORTED_TUPLET_GROUP'],
    ['missing stop', (x: string) => x.replace('<tuplet type="stop" number="1"/>',''), 'UNSUPPORTED_TUPLET_GROUP'],
    ['mismatched number', (x: string) => x.replace('<tuplet type="stop" number="1"/>','<tuplet type="stop" number="2"/>'), 'UNSUPPORTED_TUPLET_GROUP'],
    ['nested group', (x: string) => x.replace('<tuplet type="start" number="1"/>','<tuplet type="start" number="1"/><tuplet type="start" number="2"/>'), 'UNSUPPORTED_TUPLET_GROUP'],
    ['wrong duration', (x: string) => x.replace('<duration>4</duration>','<duration>5</duration>'), 'UNSUPPORTED_NOTATED_DURATION'],
    ['normal unit mismatch', (x: string) => x.replace('<normal-type>eighth</normal-type>','<normal-type>quarter</normal-type>'), 'UNSUPPORTED_TUPLET_GROUP'],
    ['normal dot', (x: string) => x.replace('<normal-type>eighth</normal-type>','<normal-type>eighth</normal-type><normal-dot/>'), 'UNSUPPORTED_TUPLET_GROUP'],
    ['display ratio mismatch', (x: string) => x.replace('<tuplet type="start" number="1"/>','<tuplet type="start" number="1"><tuplet-actual><tuplet-number>5</tuplet-number></tuplet-actual></tuplet>'), 'UNSUPPORTED_TUPLET_GROUP'],
  ])('diagnoses %s rather than silently inventing a group', (_, change, code) => {
    const result = convertScore(parsed(change(tupletXml())), options, { allowIncompleteMeasures: true })
    expect(result.status).toBe('unsupported')
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code }))
  })
  it('rejects a different ratio without rounding it to triplets', () => {
    expect(convert(tupletXml(5,4,'16th',2))).toMatchObject({ status: 'unsupported' })
  })
  it('rejects lone graphic tuplets with no sounding ratio', () => {
    expect(convert(tupletXml().replaceAll(/<time-modification>.*?<\/time-modification>/g,''))).toMatchObject({ status: 'unsupported' })
  })
  it('keeps tuplets independent when backup introduces another voice', () => {
    const xml = tupletXml().replace('</measure>', '<backup><duration>12</duration></backup><note><pitch><step>G</step><octave>3</octave></pitch><duration>12</duration><voice>2</voice><type>quarter</type></note></measure>')
    expect(ok(xml).measures[0].events).toHaveLength(3)
    const other = convertScore(parsed(xml), { ...options,selection: { partId: 'P1', voiceId: '2' } })
    expect(other.status).toBe('ok')
    if (other.status === 'ok') expect(other.value.tuplets ?? []).toHaveLength(0)
  })
  it('preserves ties inside sextuplets and ordinary notes around groups', () => {
    const doc = ok(fixtureText('tuplets.musicxml'))
    expect(doc.measures.map(m => m.durationQ)).toEqual([q(4),q(4)])
    expect(doc.measures[0].events[3]).toMatchObject({ durationQ: q(1),onsetQ: q(1) })
    expect(doc.measures[1].events[12]).toMatchObject({ kind: 'rest',durationQ: q(2),onsetQ: q(2) })
    expect(doc.ties).toEqual([{ fromEventId: 'P1:m1:e6',toEventId: 'P1:m1:e7' }])
    expect(doc.tuplets).toHaveLength(4)
  })
  it('rejects cross-measure groups, gaps and truncated member lists', () => {
    const base = tupletXml()
    const notes = base.match(/<note>.*?<\/note>/g)!
    for (const changed of [
      base.replace(notes[2], `</measure><measure number="2">${notes[2]}`),
      base.replace(notes[1], `<forward><duration>1</duration></forward>${notes[1]}`),
      base.replace(notes[1], ''),
    ]) expect(convert(changed)).toMatchObject({ status: 'unsupported',diagnostics: [expect.objectContaining({ code: 'UNSUPPORTED_TUPLET_GROUP' })] })
  })
  it('rejects mixed values, dotted members, mismatched ratios and missing member ratios', () => {
    const base = tupletXml()
    for (const changed of [
      base.replace('<type>eighth</type>', '<type>quarter</type>'),
      base.replace('<type>eighth</type>', '<type>eighth</type><dot/>'),
      base.replace('<normal-notes>2</normal-notes>', '<normal-notes>4</normal-notes>'),
      base.replace(/<time-modification>.*?<\/time-modification>/, ''),
    ]) expect(convert(changed)).toMatchObject({ status: 'unsupported',diagnostics: [expect.objectContaining({ code: 'UNSUPPORTED_TUPLET_GROUP' })] })
  })
  it('rejects malformed graphical endpoints and tremolo combinations in parsing', () => {
    expect(parseText(tupletXml().replace('type="start"', 'type="continue"')).status).toBe('invalid')
    expect(parseText(tupletXml().replace('<notations>', '<notations><ornaments><tremolo type="start">3</tremolo></ornaments>'))).toMatchObject({ status: 'unsupported' })
  })
  it('preserves metadata through pitch editing and undo while blocking destructive rhythm edits', () => {
    const input = parsed(tupletXml()), store = createEditorStore(input)
    store.getState().configure(options); store.getState().select('P1:m0:e0')
    store.getState().edit({ kind: 'pitch',pitch: { step: 'G', alter: 0,octave: 6 } })
    expect(store.getState().conversion?.status).toBe('ok')
    expect(store.getState().present.score.parts[0].measures[0].events[0]).toMatchObject({ pitch: { step: 'G',octave: 6 } })
    store.getState().undo()
    expect(store.getState().present.score).toEqual(input)
    store.getState().redo()
    expect(store.getState().conversion?.status).toBe('ok')
    const before = store.getState().present
    store.getState().edit({ kind: 'rhythm',type: 'quarter',dots: 0 })
    expect(store.getState().present).toBe(before)
    expect(store.getState().error).toMatch(/连音/)
    expect(editEvent(input,options.selection,'P1:m0:e0',{ kind: 'rhythm',type: 'quarter',dots: 0 }).status).toBe('unsupported')
  })
})
