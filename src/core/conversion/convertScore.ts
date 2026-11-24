import type { ConversionOptions, ConversionResult, JianpuEvent, JianpuMeasure, JianpuNote } from '../model/jianpuDocument'
import type { ScoreDiagnostic, ScoreDocument } from '../model/scoreDocument'
import { add, compare, rational } from '../model/rational'
import { selectVoice } from '../model/selectVoice'
import { AccidentalState } from './accidentals'
import { ConversionFailure, fail } from './diagnostics'
import { convertPitch } from './pitch'
import { convertRhythm } from './rhythm'
import { resolveTies } from './ties'
import { resolveTuplets } from './tuplets'
import { resolveTonality, tonalityId, validateOptions } from './tonality'

/** Pure conversion of a valid ScoreDocument. No DOM, UI, network or AI services. */
export function convertScore(score: ScoreDocument, options: ConversionOptions, preview: { allowIncompleteMeasures?: boolean } = {}): ConversionResult {
  try {
    const diagnostics: ScoreDiagnostic[] = []
    validateOptions(options)
    const selection = selectVoice(score, options.selection)
    if (selection.status !== 'ok') return selection
    const tuplets = resolveTuplets(selection.value.measures)
    for (const measure of selection.value.measures) {
      if (!measure.implicit && measure.nominalDurationQ && compare(measure.durationQ, measure.nominalDurationQ) !== 0) {
        if (!preview.allowIncompleteMeasures) fail('UNSUPPORTED_MEASURE_LENGTH', '普通小节长度与拍号不一致；请校对原谱或明确标记弱起小节。', measure.events[0]?.source)
        diagnostics.push({ code: 'MEASURE_LENGTH_MISMATCH',severity: 'warning',message: `第 ${measure.number} 小节${compare(measure.durationQ,measure.nominalDurationQ) < 0 ? '欠拍' : '超拍'}；保留当前编辑时值，尚未配平。`,source: measure.events[0]?.source })
      }
      let end = rational(0)
      for (const event of measure.events) {
        if (event.kind === 'rest' && event.measureRest && (compare(event.onsetQ, rational(0)) !== 0 || compare(event.durationQ, measure.durationQ) !== 0)) {
          fail('INVALID_MEASURE_REST', '全小节休止必须从小节起点覆盖整个小节。', event.source, 'invalid')
        }
        if (compare(event.onsetQ, end) < 0 || (event.kind === 'note' && event.chordOf !== null)) {
          fail('UNSUPPORTED_POLYPHONY', '所选 voice 含和弦或重叠事件，当前仅转换单音旋律。', event.source)
        }
        end = add(event.onsetQ, event.durationQ)
      }
    }
    const ties = resolveTies(selection.value.measures)
    const tieFrom = new Map(ties.map((tie) => [tie.toEventId, tie.fromEventId]))
    const convertedNotes = new Map<string, JianpuNote>()
    const accidentals = new AccidentalState(options.accidentalPolicy)
    let lastTonality = ''
    const measures: JianpuMeasure[] = selection.value.measures.map((measure) => {
      accidentals.reset()
      let changeIndex = 0
      const events: JianpuEvent[] = measure.events.map((event) => {
        // Even a key change followed by a change back before the next note resets carry.
        while (changeIndex < measure.attributeChanges.length && compare(measure.attributeChanges[changeIndex].onsetQ, event.onsetQ) <= 0) {
          if (measure.attributeChanges[changeIndex].patch.keys) accidentals.reset()
          changeIndex++
        }
        const key = event.attributes.keys[String(event.staff)] ?? event.attributes.keys['*']
        const tonality = resolveTonality(key, options, event.source)
        const signature = tonalityId(tonality)
        if (signature !== lastTonality) accidentals.reset()
        lastTonality = signature
        const base = {
          eventId: event.id, source: event.source, staff: event.staff,
          onsetQ: event.onsetQ, durationQ: event.durationQ,
          rhythm: convertRhythm(event), tonality,
          time: event.attributes.times[String(event.staff)] ?? event.attributes.times['*'] ?? null,
        }
        if (event.kind === 'rest') return { ...base, kind: 'rest', digit: 0 }
        const pitch = convertPitch(event.pitch, tonality, options, event.source)
        const preceding = convertedNotes.get(tieFrom.get(event.id) ?? '')
        const continuation = !!preceding && tonalityId(preceding.tonality) === signature && preceding.degree === pitch.degree && preceding.octaveShift === pitch.octaveShift && preceding.alteration === pitch.alteration
        const note: JianpuNote = { ...base, ...pitch, kind: 'note', sourcePitch: { ...event.pitch }, displayAccidental: accidentals.display(pitch, continuation) }
        convertedNotes.set(event.id, note)
        return note
      })
      return { id: measure.id, index: measure.index, number: measure.number, implicit: measure.implicit, durationQ: measure.durationQ, nominalDurationQ: measure.nominalDurationQ, events }
    })
    return { status: 'ok', value: { schemaVersion: 1, title: score.title, options, measures, ties, ...(tuplets.length ? { tuplets } : {}) }, diagnostics }
  } catch (error) {
    if (error instanceof ConversionFailure) return { status: error.status, diagnostics: [error.diagnostic] }
    if (error instanceof RangeError) return { status: 'invalid', diagnostics: [{ code: 'NUMERIC_RANGE', severity: 'error', message: '音乐时间数值超出安全有理数范围。' }] }
    throw error
  }
}
