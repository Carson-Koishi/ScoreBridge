import { add, compare, divide, rational, subtract, type Rational } from '../model/rational'
import type { AttributeChange, AttributeState, CursorMove, NoteEvent, ScoreEvent, ScoreMeasure, SourceRef } from '../model/scoreDocument'
import { applyAttributes, attributeTimeline } from './attributeTimeline'
import { fail, reportIgnored, type ParseContext } from './diagnostics'
import { meterDuration, parseAttributes } from './parseAttributes'
import { parseNote } from './parseNote'
import { child, children, numeric, staffNumber, text } from './xml'

const maximum = (a: Rational, b: Rational) => compare(a, b) >= 0 ? a : b

function nominalDuration(attributes: AttributeState): Rational | null {
  const meters = Object.entries(attributes.times)
    .filter(([staff]) => staff !== '*' && Number(staff) <= attributes.staves)
    .map(([, meter]) => meter)
  if (meters.length < attributes.staves) {
    const fallback = attributes.times['*']
    if (!fallback) return null
    meters.push(fallback)
  }
  let maximumDuration = rational(0)
  for (const meter of meters) {
    const duration = meterDuration(meter)
    if (!duration) return null
    maximumDuration = maximum(maximumDuration, duration)
  }
  return maximumDuration
}

export function parseMeasure(element: Element, partId: string, index: number, inherited: AttributeState, context: ParseContext): { measure: ScoreMeasure; finalAttributes: AttributeState } {
  const number = element.getAttribute('number')
  if (number === null) fail('INVALID_MEASURE', 'measure 缺少 number。')
  let cursor = rational(0)
  let extent = rational(0)
  let state = inherited
  let anchor: NoteEvent | null = null
  let timedContentSeen = false
  const events: ScoreEvent[] = []
  const changes: AttributeChange[] = []
  const moves: CursorMove[] = []
  const nodes = children(element)

  nodes.forEach((node, childIndex) => {
    const source: SourceRef = { partId, measureIndex: index, measureNumber: number, childIndex }
    switch (node.localName) {
      case 'attributes': {
        const patch = parseAttributes(node, source, context)
        if (patch.divisions && (!state.divisions || compare(patch.divisions, state.divisions) !== 0) && timedContentSeen) {
          fail('UNSUPPORTED_DIVISIONS_CHANGE', '暂不支持在已读取时间内容后改变小节内 divisions。', source, 'unsupported')
        }
        const next = applyAttributes(state, patch)
        if (patch.times && cursor.numerator !== 0 && JSON.stringify(next.times) !== JSON.stringify(state.times)) {
          fail('UNSUPPORTED_TIME_CHANGE', '暂不支持小节内部拍号改变。', source, 'unsupported')
        }
        changes.push({ onsetQ: cursor, source, patch })
        state = next
        anchor = null
        break
      }
      case 'note': {
        const noteSource = { ...source, eventIndex: events.length }
        if (++context.eventCount > context.maxEvents) fail('EVENT_LIMIT_EXCEEDED', '音符与休止事件数量超过解析限额。', noteSource)
        const parsed = parseNote(node, noteSource, cursor, state, context)
        let event = parsed.event
        if (parsed.chord) {
          if (!anchor || event.kind !== 'note' || event.voiceId !== anchor.voiceId || compare(event.durationQ, anchor.durationQ) > 0) {
            fail('INVALID_CHORD', 'chord 必须接在同声部的音符后，且时值不超过和弦主音符。', noteSource)
          }
          event = { ...event, onsetQ: anchor.onsetQ, chordOf: anchor.id }
        } else {
          cursor = add(cursor, event.durationQ)
          anchor = event.kind === 'note' ? event : null
        }
        events.push(event)
        extent = maximum(extent, add(event.onsetQ, event.durationQ))
        timedContentSeen = true
        break
      }
      case 'backup':
      case 'forward': {
        if (!state.divisions) fail('MISSING_DIVISIONS', '游标移动前缺少 divisions。', source)
        const duration = numeric(text(node, 'duration', source), 'INVALID_DURATION', 'duration', source, true)
        const durationQ = divide(duration, state.divisions)
        const fromQ = cursor
        cursor = node.localName === 'backup' ? subtract(cursor, durationQ) : add(cursor, durationQ)
        if (cursor.numerator < 0) fail('BACKUP_BEFORE_MEASURE', 'backup 越过了当前小节起点。', source)
        const voiceId = text(node, 'voice', source)
        const staffText = text(node, 'staff', source)
        if (voiceId === '') fail('INVALID_VOICE', 'voice 不能为空。', source)
        if (node.localName === 'backup' && (voiceId !== null || staffText !== null)) fail('INVALID_BACKUP', 'backup 不能指定 voice/staff。', source)
        moves.push({ kind: node.localName, source, fromQ, toQ: cursor, durationQ, voiceId, staff: staffText === null ? null : staffNumber(staffText, source) })
        extent = maximum(extent, cursor)
        timedContentSeen = true
        anchor = null
        break
      }
      default:
        reportIgnored(context, `measure/${node.localName}`, source)
    }
  })

  const timeline = attributeTimeline(inherited, changes)
  const resolvedEvents = events.map((event): ScoreEvent => ({ ...event, attributes: timeline.at(event.onsetQ) }))
    .sort((a, b) => compare(a.onsetQ, b.onsetQ) || a.source.childIndex - b.source.childIndex)
  for (const event of resolvedEvents) {
    if (event.staff > event.attributes.staves) fail('INVALID_STAFF', '音符 staff 超过已声明的 staves。', event.source)
  }
  const nominalDurationQ = nominalDuration(timeline.initial)
  for (const move of moves) {
    if (move.kind !== 'forward') continue
    const at = timeline.at(move.fromQ)
    const bound = move.staff === null ? nominalDurationQ : meterDuration(at.times[String(move.staff)] ?? at.times['*'])
    if (bound && compare(move.toQ, bound) > 0) fail('FORWARD_OUT_OF_MEASURE', 'forward 越过了拍号声明的小节范围。', move.source)
  }
  const implicit = element.getAttribute('implicit') === 'yes'
  if (!implicit && nominalDurationQ && compare(extent, nominalDurationQ) !== 0) {
    context.diagnostics.push({ code: 'MEASURE_LENGTH_MISMATCH', severity: 'warning', message: '小节实际跨度与拍号长度不一致；保留原始时间轴，未自动补齐或截断。', source: { partId, measureIndex: index, measureNumber: number, childIndex: 0 } })
  }
  // Some exporters (including Sibelius 22.12) omit rest@measure while writing
  // a whole-rest glyph for meters other than 4/4. Infer only an unambiguous
  // complete rest; never alter duration, fill a gap, or override measure="no".
  const voiceCounts = new Map<string, number>()
  for (const event of resolvedEvents) voiceCounts.set(event.voiceId, (voiceCounts.get(event.voiceId) ?? 0) + 1)
  const normalizedEvents = resolvedEvents.map((event): ScoreEvent => {
    if (event.kind !== 'rest' || event.measureRest || implicit || event.onsetQ.numerator !== 0 ||
        voiceCounts.get(event.voiceId) !== 1 || event.written.dots !== 0 ||
        (event.written.type !== null && (event.written.type !== 'whole' || compare(event.durationQ, rational(4)) === 0))) return event
    const rest = child(nodes[event.source.childIndex], 'rest', event.source)
    const meter = meterDuration(event.attributes.times[String(event.staff)] ?? event.attributes.times['*'])
    if (!rest || rest.hasAttribute('measure') || !meter || compare(event.durationQ, meter) !== 0 || compare(event.durationQ, extent) !== 0) return event
    context.diagnostics.push({ code: 'INFERRED_MEASURE_REST', severity: 'warning',
      message: '源文件未标明整小节休止；该声部唯一休止从小节起点覆盖完整拍数，已按整小节休止解释，原始时值未改变。', source: event.source })
    return { ...event, measureRest: true }
  })
  return {
    finalAttributes: timeline.final,
    measure: {
      id: `${partId}:m${index}`, index, number, implicit, attributes: timeline.initial,
      attributeChanges: timeline.changes, events: normalizedEvents, cursorMoves: moves,
      durationQ: extent, nominalDurationQ,
    },
  }
}
