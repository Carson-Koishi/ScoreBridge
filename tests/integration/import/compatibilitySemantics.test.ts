import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import type { Pitch, TimeSignature } from '@/core/model/scoreDocument'
import type { Rational } from '@/core/model/rational'

const root = resolve('tests/fixtures/compatibility')
const sources: { id: string; file: string }[] = ['scorewriter-sources.json','suite-sources.json']
  .flatMap(file => JSON.parse(readFileSync(resolve(root,file),'utf8')))
interface ExpectedEvent {
  pitch: string; onset: string; duration: string; type: string | null; dots: number
  jianpu: number[] | null; accidental: string | null; key?: [number,string]
}
interface Oracle {
  id: string; voice: string; tonality: string; evidence: string
  measures: { events: ExpectedEvent[]; time: string; key: [number,string]; tonic: string; implicit: boolean }[]
  ties: [number,number,number,number][]
}
const oracles: Oracle[] = JSON.parse(readFileSync(resolve(root,'oracles.json'),'utf8'))
const fraction = (q: Rational) => q.denominator === 1 ? String(q.numerator) : `${q.numerator}/${q.denominator}`
const pitchName = (p: Pitch) => `${p.step}${p.alter === 1 ? '#' : p.alter === -1 ? 'b' : p.alter === 0 ? '' : `(${p.alter})`}${p.octave}`
const meter = (t?: TimeSignature | null) => t?.kind === 'metered'
  ? t.groups.map(g => `${g.beats.join('+')}/${g.beatType}`).join(' + ') : null

describe('independent, fixed musical transcripts (not generated engine snapshots)', () => {
  it.each(oracles)('$id voice $voice: exact pitches, onsets, durations, keys, meters, digits and ties', async oracle => {
    const source = sources.find(s => s.id === oracle.id)!
    const bytes = new Uint8Array(readFileSync(resolve(root,source.file)))
    const imported = await readScoreFile(new File([bytes],source.file.split('/').at(-1)!))
    expect(imported.status).toBe('ok')
    if (imported.status !== 'ok') throw new Error(imported.error.message)
    const parsed = parseMusicXml(imported.value.document)
    expect(parsed.status,JSON.stringify(parsed.diagnostics)).toBe('ok')
    if (parsed.status !== 'ok') throw new Error('Parsing failed')
    const part = parsed.value.parts.find(p => p.id === 'P1')!
    expect(part.measures).toHaveLength(oracle.measures.length)
    for (const [i,m] of part.measures.entries()) {
      const expected = oracle.measures[i]
      expect(m.implicit).toBe(expected.implicit)
      expect(m.events.filter(e => e.voiceId === oracle.voice).map(e => ({
        pitch: e.kind === 'note' ? pitchName(e.pitch) : 'R', onset: fraction(e.onsetQ), duration: fraction(e.durationQ),
        type: e.written.type, dots: e.written.dots,
        key: [ (e.attributes.keys[String(e.staff)] ?? e.attributes.keys['*'])?.fifths,
          (e.attributes.keys[String(e.staff)] ?? e.attributes.keys['*'])?.mode ],
        time: meter(e.attributes.times[String(e.staff)] ?? e.attributes.times['*']),
      }))).toEqual(expected.events.map(e => ({ pitch:e.pitch,onset:e.onset,duration:e.duration,type:e.type,dots:e.dots,key:e.key ?? expected.key,time:expected.time })))
    }
    const result = convertScore(parsed.value, {
      selection: { partId:'P1',voiceId:oracle.voice },
      tonality: oracle.tonality === 'score' ? { source:'score' } : { source:'manual',tonic:{step:'C',alter:0},mode:'major' },
      referenceTonicOctave:4,minorBasis:'natural-minor',accidentalPolicy:'measure',
    })
    expect(result.status,JSON.stringify(result.diagnostics)).toBe('ok')
    if (result.status !== 'ok') throw new Error('Conversion failed')
    expect(result.value.measures.map(m => m.events.map(e => ({
      pitch:e.kind === 'note' ? pitchName(e.sourcePitch) : 'R',onset:fraction(e.onsetQ),duration:fraction(e.durationQ),
      jianpu:e.kind === 'note' ? [e.degree,e.alteration,e.octaveShift] : null,
      accidental:e.kind === 'note' ? e.displayAccidental : null,
      tonic:`${e.tonality.tonic.step}${e.tonality.tonic.alter === 1 ? '#' : e.tonality.tonic.alter === -1 ? 'b' : ''}`,
      mode:e.tonality.mode,
    })))).toEqual(oracle.measures.map(m => m.events.map(e => ({ pitch:e.pitch,onset:e.onset,duration:e.duration,jianpu:e.jianpu,accidental:e.accidental,tonic:m.tonic,mode:'major' }))))
    expect(result.value.ties).toEqual(oracle.ties.map(([a,b,c,d]) => ({
      fromEventId:result.value.measures[a].events[b].eventId,toEventId:result.value.measures[c].events[d].eventId,
    })))
    const lines: Record<string,number> = { whole:0,half:0,quarter:0,eighth:1,'16th':2,'32nd':3,'64th':4 }
    for (const [i,m] of result.value.measures.entries()) for (const [j,e] of m.events.entries()) {
      const expected=oracle.measures[i].events[j]
      expect(e.rhythm.augmentationDots).toBe(expected.dots)
      expect(e.rhythm.underlines).toBe(expected.type === null ? 0 : lines[expected.type])
      expect(e.rhythm.extensionCount).toBe(expected.pitch === 'R' ? 0 : expected.type === 'whole' ? 3 : expected.type === 'half' ? 1 : 0)
    }
  })
})
