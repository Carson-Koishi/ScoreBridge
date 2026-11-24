import { expect } from 'vitest'
import { rational as q, add } from '@/core/model/rational'
import type { AttributeState, NoteEvent, ScoreDocument, ScoreEvent, ScoreMeasure } from '@/core/model/scoreDocument'
import type { ConversionOptions } from '@/core/model/jianpuDocument'
import { convertScore } from '@/core/conversion/convertScore'

export const options: ConversionOptions = {
  selection: { partId: 'P1', voiceId: '1' }, tonality: { source: 'score' },
  referenceTonicOctave: 4, minorBasis: 'natural-minor', accidentalPolicy: 'measure',
}
export const attrs: AttributeState = { divisions: q(4), staves: 1, keys: { '*': { fifths: 0, mode: 'major' } }, times: {}, clefs: {} }
export function n(step: NoteEvent['pitch']['step'] = 'C', alter = 0, octave = 4, patch: Partial<NoteEvent> = {}): NoteEvent {
  return {
    id: '', kind: 'note', source: { partId: 'P1', measureIndex: 0, measureNumber: '1', childIndex: 0 },
    voiceId: '1', staff: 1, onsetQ: q(0), durationQ: q(1), sourceDuration: q(4), divisions: q(4),
    written: { type: 'quarter', dots: 0 }, attributes: attrs, pitch: { step, alter, octave },
    accidental: null, chordOf: null, ties: [], ...patch,
  }
}
export function score(bars: ScoreEvent[][]): ScoreDocument {
  const measures: ScoreMeasure[] = bars.map((events, i) => {
    let cursor = q(0)
    const timed = events.map((event, j) => {
      const output = { ...event, id: `P1:m${i}:e${j}`, onsetQ: cursor, source: { partId: 'P1', measureIndex: i, measureNumber: String(i + 1), childIndex: j, eventIndex: j } }
      cursor = add(cursor, event.durationQ)
      return output
    })
    return { id: `P1:m${i}`, index: i, number: String(i + 1), implicit: true, attributes: attrs, attributeChanges: [], events: timed, cursorMoves: [], durationQ: cursor, nominalDurationQ: null }
  })
  return { schemaVersion: 1, title: 'Test score', musicXmlVersion: '4.0', parts: [{ id: 'P1', name: 'Melody', voiceIds: ['1'], measures }] }
}
export function converted(input: ScoreDocument, overrides: Partial<ConversionOptions> = {}) {
  const result = convertScore(input, { ...options, ...overrides })
  expect(result.status, JSON.stringify(result.diagnostics)).toBe('ok')
  if (result.status !== 'ok') throw new Error('Conversion failed')
  return result.value
}
export function notes(input: ScoreDocument, overrides: Partial<ConversionOptions> = {}) {
  return converted(input, overrides).measures.flatMap((m) => m.events).filter((e) => e.kind === 'note')
}
