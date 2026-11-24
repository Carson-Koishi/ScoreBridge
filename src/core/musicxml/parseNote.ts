import { divide, type Rational } from '../model/rational'
import type { AttributeState, NoteEvent, Pitch, ScoreEvent, SourceRef } from '../model/scoreDocument'
import { fail, reportIgnored, type ParseContext } from './diagnostics'
import { child, children, integer, numeric, staffNumber, text } from './xml'
import { parseTies } from './parseTies'
import { parseTuplets } from './parseTuplets'

const NOTE_TYPES = new Set(['maxima', 'long', 'breve', 'whole', 'half', 'quarter', 'eighth', '16th', '32nd', '64th', '128th', '256th', '512th', '1024th'])

export function parseNote(element: Element, source: SourceRef, onsetQ: Rational, attributes: AttributeState, context: ParseContext): { event: ScoreEvent; chord: boolean } {
  for (const [tag, code] of [['grace', 'UNSUPPORTED_GRACE'], ['unpitched', 'UNSUPPORTED_UNPITCHED'], ['cue', 'UNSUPPORTED_CUE']]) {
    if (child(element, tag, source)) fail(code, `当前 Parser 暂不支持 ${tag}。`, source, 'unsupported')
  }
  if (!attributes.divisions) fail('MISSING_DIVISIONS', '音符前缺少 divisions。', source)
  const duration = numeric(text(element, 'duration', source), 'INVALID_DURATION', 'duration', source, true)
  const voiceId = text(element, 'voice', source) ?? '1'
  if (!voiceId) fail('INVALID_VOICE', 'voice 不能为空。', source)
  const type = text(element, 'type', source)
  if (type !== null && !NOTE_TYPES.has(type)) fail('INVALID_NOTE_TYPE', '未知的音符 type。', source)
  const base = {
    id: `${source.partId}:m${source.measureIndex}:e${source.eventIndex}`, source, voiceId,
    staff: staffNumber(text(element, 'staff', source), source), onsetQ,
    durationQ: divide(duration, attributes.divisions), sourceDuration: duration, divisions: attributes.divisions,
    written: { type, dots: children(element, 'dot').length }, attributes, ...parseTuplets(element, source),
  }
  const rest = child(element, 'rest', source)
  const pitchNode = child(element, 'pitch', source)
  const chord = !!child(element, 'chord', source)
  if (!!rest === !!pitchNode) fail('INVALID_PITCH', '音符必须恰有一个 pitch 或 rest。', source)
  const supported = new Set(['pitch', 'rest', 'duration', 'voice', 'staff', 'type', 'dot', 'accidental', 'chord', 'tie', 'notations', 'time-modification'])
  for (const node of children(element)) if (!supported.has(node.localName)) reportIgnored(context, `note/${node.localName}`, source)
  const tieInfo = parseTies(element, source, context)
  if (rest) {
    if (chord) fail('INVALID_CHORD', '休止符不能作为当前实现中的和弦成员。', source)
    if (tieInfo.ties.length || tieInfo.notationTies.length) fail('INVALID_TIE', '休止符不能作为延音线端点。', source)
    return { event: { ...base, kind: 'rest', measureRest: rest.getAttribute('measure') === 'yes' }, chord: false }
  }
  const step = text(pitchNode!, 'step', source)
  const octaveText = text(pitchNode!, 'octave', source)
  if (!step || !/^[A-G]$/.test(step) || octaveText === null || !/^[0-9]$/.test(octaveText)) fail('INVALID_PITCH', 'pitch 需要 A–G 的 step 和 0–9 的 octave。', source)
  const alter = numeric(text(pitchNode!, 'alter', source) ?? '0', 'INVALID_PITCH', 'alter', source)
  const pitch: Pitch = { step: step as Pitch['step'], alter: alter.numerator / alter.denominator, octave: integer(octaveText, 'octave', source) }
  const event: NoteEvent = { ...base, kind: 'note', pitch, accidental: text(element, 'accidental', source), chordOf: null, ...tieInfo }
  return { event, chord }
}
