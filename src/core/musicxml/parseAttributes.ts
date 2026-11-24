import { add, rational, type Rational } from '../model/rational'
import type { AttributePatch, Clef, KeySignature, SourceRef, TimeSignature } from '../model/scoreDocument'
import { fail, reportIgnored, type ParseContext } from './diagnostics'
import { child, children, integer, numeric, staffNumber, text } from './xml'

function parseTime(element: Element, source: SourceRef): TimeSignature {
  if (child(element, 'senza-misura', source)) {
    if (children(element, 'beats').length) fail('INVALID_TIME', '无拍号与拍号不能同时存在。', source)
    return { kind: 'unmetered' }
  }
  const entries = children(element).filter((node) => ['beats', 'beat-type'].includes(node.localName))
  if (!entries.length || entries.length % 2) fail('INVALID_TIME', '拍号缺少成对的 beats/beat-type。', source)
  const groups: { beats: number[]; beatType: number }[] = []
  for (let i = 0; i < entries.length; i += 2) {
    if (entries[i].localName !== 'beats' || entries[i + 1].localName !== 'beat-type') fail('INVALID_TIME', '拍号分组顺序错误。', source)
    const beatTokens = (entries[i].textContent ?? '').split('+').map(n => n.trim())
    // MusicXML beats is a string; Finale v25 exports e.g. 3.5/8. The model
    // supports integer/additive meters only, so distinguish this from bad XML.
    if (beatTokens.some(n => /^(?:\d+\.\d*|\.\d+)$/.test(n) && Number(n) > 0)) {
      fail('UNSUPPORTED_BEATS', '暂不支持小数拍数（例如 3.5/8）；不会取整或改写拍号。', source, 'unsupported')
    }
    const beats = beatTokens.map(n => integer(n, 'beats', source, 1))
    const beatType = integer(entries[i + 1].textContent?.trim() ?? null, 'beat-type', source, 1)
    groups.push({ beats, beatType })
  }
  return { kind: 'metered', groups, symbol: element.getAttribute('symbol') }
}

export function meterDuration(time?: TimeSignature): Rational | null {
  if (!time || time.kind === 'unmetered') return null
  let total = rational(0)
  for (const group of time.groups) for (const beats of group.beats) total = add(total, rational(beats * 4, group.beatType))
  return total
}

export function parseAttributes(element: Element, source: SourceRef, context: ParseContext): AttributePatch {
  const patch: { divisions?: Rational; staves?: number; keys?: Record<string, KeySignature>; times?: Record<string, TimeSignature>; clefs?: Record<string, Clef> } = {}
  const divisions = child(element, 'divisions', source)
  if (divisions) patch.divisions = numeric(divisions.textContent, 'INVALID_DIVISIONS', 'divisions', source, true)
  const staves = child(element, 'staves', source)
  if (staves) patch.staves = integer(staves.textContent, 'staves', source, 1)
  for (const node of children(element)) {
    if (['transpose', 'for-part'].includes(node.localName)) fail('UNSUPPORTED_TRANSPOSITION', '当前 Parser 暂不处理移调乐器。', source, 'unsupported')
    if (node.localName === 'key') {
      if (children(node).some((item) => item.localName.startsWith('key-'))) fail('UNSUPPORTED_KEY', '暂不支持非传统或八度限定调号。', source, 'unsupported')
      const fifths = integer(text(node, 'fifths', source), 'fifths', source)
      const key = node.hasAttribute('number') ? String(staffNumber(node.getAttribute('number'), source)) : '*'
      patch.keys ??= {}
      if (patch.keys[key]) fail('DUPLICATE_ATTRIBUTE', '同一 staff 有多个调号。', source)
      patch.keys[key] = { fifths, mode: text(node, 'mode', source) || 'unknown' }
    } else if (node.localName === 'time') {
      const key = node.hasAttribute('number') ? String(staffNumber(node.getAttribute('number'), source)) : '*'
      patch.times ??= {}
      if (patch.times[key]) fail('DUPLICATE_ATTRIBUTE', '同一 staff 有多个拍号。', source)
      patch.times[key] = parseTime(node, source)
      if (child(node, 'interchangeable', source)) reportIgnored(context, 'time/interchangeable', source)
    } else if (node.localName === 'clef') {
      if (node.getAttribute('additional') === 'yes') fail('UNSUPPORTED_CLEF', '暂不支持附加谱号。', source, 'unsupported')
      const key = String(staffNumber(node.getAttribute('number'), source))
      const sign = text(node, 'sign', source)
      if (!sign || !['G', 'F', 'C', 'percussion', 'TAB', 'jianpu', 'none'].includes(sign)) fail('INVALID_CLEF', '谱号 sign 无效。', source)
      const line = text(node, 'line', source)
      const octave = text(node, 'clef-octave-change', source)
      patch.clefs ??= {}
      if (patch.clefs[key]) fail('DUPLICATE_ATTRIBUTE', '同一 staff 有多个谱号。', source)
      patch.clefs[key] = { sign, line: line === null ? null : integer(line, 'clef/line', source, 1), octaveChange: octave === null ? 0 : integer(octave, 'clef-octave-change', source) }
    } else if (!['divisions', 'staves'].includes(node.localName)) reportIgnored(context, `attributes/${node.localName}`, source)
  }
  return patch
}
