import type { ScoreDocument, ScoreResult, SelectedVoice, VoiceSelection } from './scoreDocument'
import { add, compare, rational } from './rational'

export function selectVoice(score: ScoreDocument, selection: VoiceSelection): ScoreResult<SelectedVoice> {
  const part = score.parts.find((item) => item.id === selection.partId)
  if (!part) return { status: 'invalid', diagnostics: [{ code: 'PART_NOT_FOUND', severity: 'error', message: '找不到选定 part。' }] }
  if (!part.voiceIds.includes(selection.voiceId)) return { status: 'invalid', diagnostics: [{ code: 'VOICE_NOT_FOUND', severity: 'error', message: '选定 part 中不存在该 voice。' }] }
  const measures = part.measures.map((measure) => ({ ...measure, events: measure.events.filter((event) => event.voiceId === selection.voiceId) }))
  let polyphonic = false
  for (const measure of measures) {
    let end = rational(0)
    for (const event of measure.events) {
      if (compare(event.onsetQ, end) < 0 || (event.kind === 'note' && event.chordOf !== null)) polyphonic = true
      const next = add(event.onsetQ, event.durationQ)
      if (compare(next, end) > 0) end = next
    }
  }
  return {
    status: 'ok', value: { partId: part.id, voiceId: selection.voiceId, measures },
    diagnostics: polyphonic ? [{ code: 'VOICE_NOT_MONOPHONIC', severity: 'warning', message: '所选 voice 含有同时发声的事件；已保留全部成员，不能直接当作单音旋律。' }] : [],
  }
}
