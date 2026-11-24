import type { SourceRef } from '../model/scoreDocument'
import { fail, reportIgnored, type ParseContext } from './diagnostics'
import { children } from './xml'

export function parseTies(element: Element, source: SourceRef, context: ParseContext) {
  const readEndpoint = (node: Element): 'start' | 'stop' => {
    if (node.hasAttribute('time-only')) fail('UNSUPPORTED_TIE', '暂不支持仅特定反复次数生效的延音线。', source, 'unsupported')
    const type = node.getAttribute('type')
    if (node.localName === 'tied' && (type === 'let-ring' || type === 'continue')) {
      fail('UNSUPPORTED_TIE', '暂不支持 let-ring 或跨系统图形 continue 延音标记。', source, 'unsupported')
    }
    if (type !== 'start' && type !== 'stop') fail('INVALID_TIE', '延音线 type 必须为 start 或 stop。', source)
    return type
  }
  const ties = children(element, 'tie').map(readEndpoint)
  const notationTies: ('start' | 'stop')[] = []
  for (const notations of children(element, 'notations')) {
    for (const node of children(notations)) {
      if (node.localName === 'tied') notationTies.push(readEndpoint(node))
      else if (node.localName !== 'tuplet') reportIgnored(context, `note/notations/${node.localName}`, source)
    }
  }
  return { ties, notationTies }
}
