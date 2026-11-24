// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { paginateScore } from '@/core/layout/paginateScore'
import { converted,n,score } from '../../helpers/conversion'

describe('A4 pagination', () => {
  it('retains every source event exactly once and uses fixed, bounded page geometry', () => {
    const doc = converted(score(Array.from({ length: 40 },() => [n(),n('D'),n('E'),n('F')])))
    const result = paginateScore(doc)
    expect(result.pages.length).toBeGreaterThan(1)
    expect(result).toEqual(paginateScore(doc))
    expect(result.pages.flatMap((p) => p.measures.flatMap((m) => m.events.map((e) => e.event)))).toEqual(doc.measures.flatMap((m) => m.events))
    for (const [i,page] of result.pages.entries()) {
      expect(page).toMatchObject({ width: 794,height: 1123,number: i+1,total: result.pages.length })
      expect(page.measures.length).toBeGreaterThan(0)
      for (const bar of page.measures) {
        expect(bar.x).toBeGreaterThanOrEqual(36)
        expect(bar.x + bar.width).toBeLessThanOrEqual(758)
        expect(bar.y).toBeGreaterThanOrEqual(110)
        expect(bar.y + bar.height).toBeLessThanOrEqual(1063)
      }
    }
  })
  it('splits wide measures at event boundaries with continuation labels instead of clipping', () => {
    const doc = converted(score([Array.from({ length: 80 },() => n())]))
    const result = paginateScore(doc)
    const bars = result.pages.flatMap((p) => p.measures)
    expect(bars.length).toBeGreaterThan(1)
    expect(bars[0].continuation).toBe(false)
    expect(bars[1].continuation).toBe(true)
    expect(bars.at(-1)?.continued).toBe(false)
    expect(bars.flatMap((m) => m.events)).toHaveLength(80)
    expect(new Set(bars.flatMap((m) => m.events).map((e) => e.event.eventId)).size).toBe(80)
  })
  it('retains both ends of ties across pages', () => {
    const events = Array.from({ length: 140 },(_,i) => n('C',0,4,{ ties: i === 0 ? ['start'] : i === 139 ? ['stop'] : ['stop','start'] }))
    const result = paginateScore(converted(score([events])))
    expect(result.pages.length).toBeGreaterThan(1)
    const links = result.pages.flatMap((p) => p.ties)
    expect(new Set(links.map((t) => `${t.fromEventId}>${t.toEventId}`)).size).toBe(139)
    expect(links.length).toBeGreaterThan(139)
  })
  it('refuses empty output rather than generating a misleading blank file', () => {
    expect(() => paginateScore(converted(score([[]])))).toThrow(/没有/)
  })
})
