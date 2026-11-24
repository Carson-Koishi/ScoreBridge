import type { Pitch, ScoreDocument, ScoreResult, VoiceSelection } from '../model/scoreDocument'
import { add, compare, divide, rational, subtract } from '../model/rational'
import { selectVoice } from '../model/selectVoice'
import { resolveTies } from '../conversion/ties'
import { ConversionFailure } from '../conversion/diagnostics'
import { writtenDuration } from './writtenDuration'
export type EditPatch = { kind: 'pitch'; pitch: Pitch } | { kind: 'rhythm'; type: string; dots: number }
export function editEvent(score: ScoreDocument, selection: VoiceSelection, id: string, patch: EditPatch): ScoreResult<ScoreDocument> {
  const error = (code: string,message: string,status: 'invalid' | 'unsupported' = 'invalid'): ScoreResult<ScoreDocument> => ({ status,diagnostics: [{ code,message,severity: 'error' }] })
  const selected = selectVoice(score,selection)
  if (selected.status !== 'ok') return selected
  if (selected.diagnostics.length) return error('UNSUPPORTED_POLYPHONY','请先选择单音旋律声部。','unsupported')
  const measure = selected.value.measures.find((m) => m.events.some((e) => e.id === id))
  const target = measure?.events.find((e) => e.id === id)
  if (!measure || !target) return error('EVENT_NOT_FOUND','所选声部中找不到该音符。')
  try {
    if (patch.kind === 'pitch') {
      const pitch = patch.pitch
      if (target.kind !== 'note' || !/^[A-G]$/.test(pitch.step) || !Number.isInteger(pitch.alter) || Math.abs(pitch.alter) > 2 || !Number.isInteger(pitch.octave) || pitch.octave < 0 || pitch.octave > 9) {
        return error('INVALID_PITCH','请选择有效音名、升降号和 0–9 的八度；休止符没有音高。')
      }
      if (JSON.stringify(target.pitch) === JSON.stringify(pitch)) return { status: 'ok',value: score,diagnostics: [] }
      const links = resolveTies(selected.value.measures)
      const connected = new Set([id])
      let changed = true
      while (changed) {
        changed = false
        for (const link of links) {
          if (connected.has(link.fromEventId) || connected.has(link.toEventId)) {
            const before = connected.size
            connected.add(link.fromEventId); connected.add(link.toEventId)
            changed ||= before !== connected.size
          }
        }
      }
      const value = { ...score,parts: score.parts.map((part) => part.id !== selection.partId ? part : {
        ...part,measures: part.measures.map((bar) => ({ ...bar,events: bar.events.map((event) => event.kind === 'note' && connected.has(event.id) ? { ...event,pitch: { ...pitch },accidental: null } : event) })),
      }) }
      return { status: 'ok',value,diagnostics: [] }
    }
    const originalBar = score.parts.find((p) => p.id === selection.partId)!.measures.find((m) => m.id === measure.id)!
    if (originalBar.events.some(e => e.timeModification || e.tupletMarks?.length)) {
      return error('UNSUPPORTED_TUPLET_EDIT', '含连音组的小节暂不支持时值或附点修改；可编辑音高和八度。', 'unsupported')
    }
    if (originalBar.events.some((e) => e.voiceId !== selection.voiceId) || originalBar.attributeChanges.some((c) => compare(c.onsetQ,rational(0)) > 0)) {
      return error('UNSUPPORTED_REFLOW','该小节有其他声部或小节内属性变化，暂不能安全顺移时值；可继续编辑音高。','unsupported')
    }
    const durationQ = writtenDuration(patch.type,patch.dots)
    if (compare(durationQ,target.durationQ) === 0 && target.written.type === patch.type && target.written.dots === patch.dots) return { status: 'ok',value: score,diagnostics: [] }
    const delta = subtract(durationQ,target.durationQ)
    const value: ScoreDocument = { ...score,parts: score.parts.map((part) => part.id !== selection.partId ? part : {
      ...part,measures: part.measures.map((bar) => bar.id !== measure.id ? bar : {
        ...bar,durationQ: add(bar.durationQ,delta),events: bar.events.map((event) => {
          if (event.id === id) return { ...event,durationQ,sourceDuration: divide(durationQ,divide(rational(1),event.divisions)),written: { type: patch.type,dots: patch.dots },...(event.kind === 'rest' ? { measureRest: false } : {}) }
          return compare(event.onsetQ,target.onsetQ) > 0 ? { ...event,onsetQ: add(event.onsetQ,delta) } : event
        }),
      }),
    }) }
    const newVoice = selectVoice(value,selection)
    if (newVoice.status === 'ok') resolveTies(newVoice.value.measures)
    return { status: 'ok',value,diagnostics: [] }
  } catch (failure) {
    if (failure instanceof ConversionFailure) return { status: failure.status === 'needs-decision' ? 'unsupported' : failure.status,diagnostics: [failure.diagnostic] }
    if (failure instanceof RangeError) return error('INVALID_RHYTHM',failure.message)
    throw failure
  }
}
