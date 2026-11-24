import type { JianpuTuplet } from '../model/jianpuDocument'
import type { ScoreEvent, ScoreMeasure } from '../model/scoreDocument'
import { add, compare } from '../model/rational'
import { fail } from './diagnostics'

const TYPES = new Set(['quarter', 'eighth', '16th', '32nd', '64th'])
export function validateTupletMember(event: ScoreEvent) {
  const ratio = event.timeModification
  if (!ratio) return
  const { actualNotes, normalNotes, normalType, normalDots } = ratio
  if (!((actualNotes === 3 && normalNotes === 2) || (actualNotes === 6 && normalNotes === 4)) ||
      !TYPES.has(event.written.type ?? '') || event.written.dots !== 0 || normalDots !== 0 ||
      (normalType !== null && normalType !== event.written.type) || (event.kind === 'rest' && event.measureRest)) {
    fail('UNSUPPORTED_TUPLET_GROUP', '当前仅支持等时值、无附点的 3:2 / 6:4 连音组（quarter 至 64th）；不自动改写其他比例或单位。', event.source)
  }
}

/** Require explicit, complete boundaries. No count-based inference from ratios alone. */
export function resolveTuplets(measures: readonly ScoreMeasure[]): JianpuTuplet[] {
  const groups: JianpuTuplet[] = []
  for (const measure of measures) {
    let active: { first: ScoreEvent; last: ScoreEvent; number: number; ids: string[] } | undefined
    for (const event of measure.events) {
      const marks = event.tupletMarks ?? [], ratio = event.timeModification
      const reject = (): never => fail('UNSUPPORTED_TUPLET_GROUP', '连音组需要匹配的起止标记、同一小节内连续等时值成员；暂不支持嵌套、跨小节或不明确分组。', event.source)
      validateTupletMember(event)
      if (!ratio) { if (marks.length || active) reject(); continue }
      if (marks.length > 1) reject()
      const mark = marks[0]
      if (mark) {
        for (const [portion, count] of [[mark.actual, ratio.actualNotes], [mark.normal, ratio.normalNotes]] as const) {
          if (portion && ((portion.number !== null && portion.number !== count) || (portion.type !== null && portion.type !== event.written.type) || portion.dots !== 0)) reject()
        }
      }
      if (mark?.type === 'start') {
        if (active) reject()
        active = { first: event, last: event, number: mark.number, ids: [] }
      }
      if (!active) reject()
      const group = active!
      const firstRatio = group.first.timeModification!
      if (firstRatio.actualNotes !== ratio.actualNotes || firstRatio.normalNotes !== ratio.normalNotes || group.first.written.type !== event.written.type || group.first.staff !== event.staff) reject()
      if (group.ids.length && compare(event.onsetQ, add(group.last.onsetQ, group.last.durationQ)) !== 0) reject()
      group.ids.push(event.id); group.last = event
      if (group.ids.length > ratio.actualNotes) reject()
      if (mark?.type === 'stop') {
        if (mark.number !== group.number || group.ids.length !== ratio.actualNotes) reject()
        groups.push({ id: `${group.first.id}:tuplet`, actualNotes: ratio.actualNotes, normalNotes: ratio.normalNotes, eventIds: group.ids })
        active = undefined
      }
    }
    if (active) fail('UNSUPPORTED_TUPLET_GROUP', '连音组在小节结束前没有匹配终点；暂不支持跨小节连音组。', active.first.source)
  }
  return groups
}
