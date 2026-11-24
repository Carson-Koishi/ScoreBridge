import type { ScoreDocument, ScorePart, ScoreResult } from '../model/scoreDocument'
import { emptyAttributes } from './attributeTimeline'
import { fail, ParseFailure, type ParseContext } from './diagnostics'
import { parseMeasure } from './parseMeasure'
import { child, children, text } from './xml'

export interface ParseOptions { maxEvents?: number }
export function parseMusicXml(document: Document, options: ParseOptions = {}): ScoreResult<ScoreDocument> {
  const context: ParseContext = { diagnostics: [], ignored: new Set(), eventCount: 0, maxEvents: options.maxEvents ?? 10_000 }
  try {
    if (!Number.isSafeInteger(context.maxEvents) || context.maxEvents <= 0) fail('INVALID_OPTIONS', 'maxEvents 必须是正整数。')
    const root = document.documentElement
    if (!root || Array.from(document.getElementsByTagName('*')).some((element) => element.localName === 'parsererror')) fail('INVALID_XML', 'XML 解析失败。')
    if (document.doctype) fail('UNSAFE_XML', '请通过导入适配器移除 DTD 后再解析。')
    if (root.localName !== 'score-partwise' || (root.namespaceURI && root.namespaceURI !== 'http://www.musicxml.org/ns/musicxml')) fail('UNSUPPORTED_ROOT', '只支持 MusicXML score-partwise。', undefined, 'unsupported')
    const partList = child(root, 'part-list')
    if (!partList) fail('INVALID_PART_LIST', '缺少 part-list。')
    const declarations = children(partList, 'score-part')
    const partNodes = children(root, 'part')
    if (!declarations.length || declarations.length !== partNodes.length) fail('INVALID_PART_LIST', 'part-list 与实际 part 数量不一致。')
    const names = new Map<string, string>()
    for (const declaration of declarations) {
      const id = declaration.getAttribute('id')?.trim()
      const name = text(declaration, 'part-name')
      if (!id || names.has(id) || name === null) fail('INVALID_PART_LIST', 'part 声明缺少身份、名称或 id 重复。')
      names.set(id, name)
    }
    const nodes = new Map<string, Element>()
    for (const node of partNodes) {
      const id = node.getAttribute('id')?.trim()
      if (!id || !names.has(id) || nodes.has(id)) fail('INVALID_PART', 'part id 未声明或重复。')
      nodes.set(id, node)
    }
    const parts: ScorePart[] = []
    for (const [id, name] of names) {
      let inherited = emptyAttributes()
      const measureNodes = children(nodes.get(id)!, 'measure')
      if (!measureNodes.length) fail('INVALID_PART', `part ${id} 没有 measure。`)
      const measures = measureNodes.map((node, index) => {
        const result = parseMeasure(node, id, index, inherited, context)
        inherited = result.finalAttributes
        return result.measure
      })
      const voiceIds = [...new Set(measures.flatMap((measure) => [
        ...measure.events.map((event) => event.voiceId),
        ...measure.cursorMoves.flatMap((move) => move.voiceId === null ? [] : [move.voiceId]),
      ]))]
      parts.push({ id, name, measures, voiceIds })
    }
    const work = child(root, 'work')
    const title = (work ? text(work, 'work-title') : null) || text(root, 'movement-title') || null
    return { status: 'ok', value: { schemaVersion: 1, musicXmlVersion: root.getAttribute('version'), title, parts }, diagnostics: context.diagnostics }
  } catch (error) {
    if (error instanceof ParseFailure) return { status: error.status, diagnostics: [...context.diagnostics, error.diagnostic] }
    if (error instanceof RangeError) return { status: 'invalid', diagnostics: [...context.diagnostics, { code: 'NUMERIC_RANGE', severity: 'error', message: '数值超出精确时间计算支持范围。' }] }
    throw error
  }
}
