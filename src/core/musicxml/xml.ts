import { decimal, type Rational } from '../model/rational'
import type { SourceRef } from '../model/scoreDocument'
import { fail } from './diagnostics'

/** Direct children only: nested metadata or foreign extensions cannot become notes. */
export function children(element: Element, name?: string): Element[] {
  return Array.from(element.children).filter((node) => node.namespaceURI === element.namespaceURI && (!name || node.localName === name))
}
export function child(element: Element, name: string, source?: SourceRef): Element | undefined {
  const matches = children(element, name)
  if (matches.length > 1) fail('DUPLICATE_ELEMENT', `重复的 ${name} 元素。`, source)
  return matches[0]
}
export function text(element: Element, name: string, source?: SourceRef): string | null {
  return child(element, name, source)?.textContent?.trim() ?? null
}
export function integer(value: string | null, field: string, source?: SourceRef, min = Number.MIN_SAFE_INTEGER): number {
  if (value === null || !/^[+-]?\d+$/.test(value.trim())) fail('INVALID_ATTRIBUTE', `${field} 必须是整数。`, source)
  const number = Number(value)
  if (!Number.isSafeInteger(number) || number < min) fail('INVALID_ATTRIBUTE', `${field} 超出支持范围。`, source)
  return number
}
export function numeric(value: string | null, code: string, field: string, source: SourceRef, positive = false): Rational {
  if (value === null) fail(code, `缺少 ${field}。`, source)
  let result: Rational
  try { result = decimal(value) } catch { fail(code, `${field} 不是支持范围内的十进制数。`, source) }
  if (positive && result.numerator <= 0) fail(code, `${field} 必须为正数。`, source)
  return result
}
export function staffNumber(value: string | null, source: SourceRef): number {
  return value === null ? 1 : integer(value, 'staff', source, 1)
}
