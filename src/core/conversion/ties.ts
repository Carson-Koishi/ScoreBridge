import { add, compare, rational, type Rational } from '../model/rational'
import type { JianpuTie } from '../model/jianpuDocument'
import type { NoteEvent, ScoreMeasure } from '../model/scoreDocument'
import { fail } from './diagnostics'
import { pitchNumber } from './pitch'

function endpoints(event: NoteEvent) {
  const sound = event.ties
  const notation = event.notationTies ?? []
  for (const marks of [sound, notation]) {
    if (new Set(marks).size !== marks.length || marks.some((t) => t !== 'start' && t !== 'stop')) fail('INVALID_TIE', '延音线端点重复或无效。', event.source, 'invalid')
  }
  if (sound.length && notation.length && (sound.length !== notation.length || sound.some((mark) => !notation.includes(mark)))) {
    fail('CONFLICTING_TIES', '声音延音标记与谱面延音标记不一致，不能自动选择其一。', event.source)
  }
  return notation.length ? notation : sound
}

export function resolveTies(measures: readonly ScoreMeasure[]): JianpuTie[] {
  const links: JianpuTie[] = []
  let offset = rational(0)
  let pending: { event: NoteEvent; end: Rational } | null = null
  for (const measure of measures) {
    for (const event of measure.events) {
      const ties = event.kind === 'note' ? endpoints(event) : []
      const stop = ties.includes('stop')
      if (pending) {
        if (event.kind !== 'note' || !stop || pitchNumber(event.pitch) !== pitchNumber(pending.event.pitch) || compare(add(offset,event.onsetQ),pending.end) !== 0) {
          fail('INVALID_TIE', '延音线必须连接连续、同实际音高的两个音符；不能跨过休止或时间空隙。', event.source, 'invalid')
        }
        links.push({ fromEventId: pending.event.id, toEventId: event.id })
        pending = null
      } else if (stop) fail('INVALID_TIE', '延音线终点没有对应起点。', event.source, 'invalid')
      if (event.kind === 'note' && ties.includes('start')) pending = { event, end: add(add(offset,event.onsetQ),event.durationQ) }
    }
    offset = add(offset, measure.durationQ)
  }
  if (pending) fail('INVALID_TIE', '延音线起点没有对应终点。', pending.event.source, 'invalid')
  return links
}
