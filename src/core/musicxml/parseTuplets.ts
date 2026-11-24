import type { SourceRef, TimeModification, TupletMark, TupletPortion } from '../model/scoreDocument'
import { fail } from './diagnostics'
import { child, children, integer, text } from './xml'

/** Preserve sounding ratios separately from graphical group endpoints. */
export function parseTuplets(element: Element, source: SourceRef) {
  const modification = child(element, 'time-modification', source)
  let timeModification: TimeModification | undefined
  if (modification) {
    timeModification = {
      actualNotes: integer(text(modification, 'actual-notes', source), 'actual-notes', source, 1),
      normalNotes: integer(text(modification, 'normal-notes', source), 'normal-notes', source, 1),
      normalType: text(modification, 'normal-type', source), normalDots: children(modification, 'normal-dot').length,
    }
    if (timeModification.normalDots && !timeModification.normalType) fail('INVALID_TUPLET', 'normal-dot 需要 normal-type。', source)
  }
  const portion = (node: Element | undefined): TupletPortion | null => {
    if (!node) return null
    const count = text(node, 'tuplet-number', source)
    return { number: count === null ? null : integer(count, 'tuplet-number', source, 1), type: text(node, 'tuplet-type', source), dots: children(node, 'tuplet-dot').length }
  }
  const tupletMarks: TupletMark[] = []
  for (const notation of children(element, 'notations')) {
    for (const node of children(notation, 'tuplet')) {
      const type = node.getAttribute('type')
      if (type !== 'start' && type !== 'stop') fail('INVALID_TUPLET', 'tuplet type 必须为 start 或 stop。', source)
      tupletMarks.push({ type, number: integer(node.getAttribute('number') ?? '1', 'tuplet number', source, 1), actual: portion(child(node, 'tuplet-actual', source)), normal: portion(child(node, 'tuplet-normal', source)) })
    }
    if (timeModification && children(notation, 'ornaments').some(o => children(o, 'tremolo').length)) {
      fail('UNSUPPORTED_TUPLET_GROUP', '暂不支持连音比例与震音组合。', source, 'unsupported')
    }
  }
  return { ...(timeModification ? { timeModification } : {}), ...(tupletMarks.length ? { tupletMarks } : {}) }
}
