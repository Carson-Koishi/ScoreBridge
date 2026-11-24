// @vitest-environment node
import { expect,it } from 'vitest'
import { headerLines,wrapText } from '@/core/layout/textLayout'
import { paginateScore } from '@/core/layout/paginateScore'
import { converted,n,score } from '../../helpers/conversion'
const measure = (text: string,size: number) => Array.from(text).reduce((sum,c) => sum+(c === 'W' ? 1.1 : 0.9)*size,0)
it.each(['W'.repeat(56),'中文标题'.repeat(80),'Mix中文123abc'.repeat(50),'á👩‍🎤'.repeat(80)])('wraps full metadata without dropping graphemes', (title) => {
  const lines = headerLines(title,'P'+'a'.repeat(200),714,measure)
  expect(lines.filter((l) => l.kind === 'title').map((l) => l.text).join('')).toBe(title)
  expect(lines.filter((l) => l.kind === 'subtitle').map((l) => l.text).join('')).toBe('P'+'a'.repeat(200))
  for (const line of lines) expect(measure(line.text,line.size)).toBeLessThanOrEqual(714)
})
it('flows many pages of metadata without losing notes or overlapping the header', () => {
  const input = { ...converted(score([[n(),n('D')]])),title: '长标题'.repeat(2500) }
  const output = paginateScore(input,measure)
  expect(output.pages.length).toBeGreaterThan(1)
  expect(output.pages.flatMap((p) => p.header.filter((l) => l.kind === 'title').map((l) => l.text)).join('')).toBe(input.title)
  expect(output.pages.flatMap((p) => p.measures.flatMap((b) => b.events))).toHaveLength(2)
  for (const page of output.pages) for (const bar of page.measures) expect(bar.y).toBeGreaterThanOrEqual(page.musicTop)
})
it('fails explicitly when a grapheme cannot fit, never silently elides', () => {
  expect(() => wrapText('W',1,21,600,measure)).toThrow('字符')
})
it('bounds measurement work for long metadata and refuses excessive output explicitly', () => {
  let longest = 0
  const boundedMeasure = (text: string,size: number) => { longest = Math.max(longest,text.length); return measure(text,size) }
  expect(wrapText('W'.repeat(8000),714,21,600,boundedMeasure).join('')).toHaveLength(8000)
  expect(longest).toBeLessThan(128)
  expect(() => headerLines('W'.repeat(100001),'',714,measure)).toThrow('限额')
})
