import { add, compare, divide, rational } from '../model/rational'
import type { JianpuRhythm } from '../model/jianpuDocument'
import type { ScoreEvent } from '../model/scoreDocument'
import { fail } from './diagnostics'
import { validateTupletMember } from './tuplets'

const TYPES = ['whole', 'half', 'quarter', 'eighth', '16th', '32nd', '64th']

export function convertRhythm(event: ScoreEvent): JianpuRhythm {
  const { type, dots } = event.written
  validateTupletMember(event)
  if (compare(event.durationQ, rational(0)) <= 0) fail('INVALID_DURATION', '时值必须大于 0。', event.source, 'invalid')
  if (event.kind === 'rest' && event.measureRest && (type === null || type === 'whole') && dots === 0) {
    return { kind: 'measure-rest', baseType: type, baseDurationQ: event.durationQ, augmentationDots: 0, underlines: 0, extensionCount: 0 }
  }
  const index = type === null ? -1 : TYPES.indexOf(type)
  if (index < 0 || !Number.isInteger(dots) || dots < 0 || dots > 2) {
    fail('UNSUPPORTED_NOTATED_DURATION', '支持 whole 至 64th 和 0–2 个附点；普通音符/休止符必须给出 type。', event.source)
  }
  const baseDurationQ = index < 2 ? rational(4 / 2 ** index) : rational(1, 2 ** (index - 2))
  let expected = baseDurationQ
  let addition = baseDurationQ
  for (let i = 0; i < dots; i++) { addition = divide(addition, rational(2)); expected = add(expected, addition) }
  if (event.timeModification) expected = divide(expected, rational(event.timeModification.actualNotes, event.timeModification.normalNotes))
  if (compare(expected, event.durationQ) !== 0) fail('UNSUPPORTED_NOTATED_DURATION', 'duration 与 type/附点不一致；不自动改写时值。', event.source)
  return {
    kind: event.kind === 'rest' && event.measureRest ? 'measure-rest' : 'written', baseType: type, baseDurationQ, augmentationDots: dots,
    underlines: Math.max(0, index - 2),
    extensionCount: event.kind === 'note' && index < 2 ? baseDurationQ.numerator - 1 : 0,
  }
}
