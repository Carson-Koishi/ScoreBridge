// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { layoutScore } from '@/core/layout/layoutScore'
import { converted, n, score } from '../../helpers/conversion'

describe('SVG layout contract', () => {
  it('keeps the selection area for extreme high notes below the context header', () => {
    const scene = layoutScore(converted(score([[n('C',0,9)]])),360)
    const bar = scene.measures[0], placed = bar.events[0]
    expect(placed.y - 43 - 5 * 7).toBeGreaterThan(bar.y + 45)
  })
  it('lays out every source event deterministically, wrapping only between bars', () => {
    const doc = converted(score([[n(),n('D')],[n('G',0,5)]]))
    const scene = layoutScore(doc,360)
    expect(scene).toEqual(layoutScore(doc,360))
    expect(scene.measures.flatMap((m) => m.events).map((p) => p.event.eventId)).toEqual(['P1:m0:e0','P1:m0:e1','P1:m1:e0'])
    expect(scene.measures[1].y).toBeGreaterThan(scene.measures[0].y)
    for (const bar of scene.measures) {
      expect(bar.x + bar.width).toBeLessThanOrEqual(scene.width)
      expect(bar.y + bar.height).toBeLessThanOrEqual(scene.height)
      for (const p of bar.events) expect(p.x).toBeGreaterThan(bar.x)
    }
  })
  it('expands to fit a very wide measure instead of clipping notes', () => {
    const scene = layoutScore(converted(score([Array.from({ length: 20 },() => n())])),360)
    expect(scene.width).toBeGreaterThan(360)
    expect(scene.measures[0].events).toHaveLength(20)
  })
  it('creates split tie curves when endpoints wrap to different lines', () => {
    const doc = converted(score([[n('C',0,4,{ ties: ['start'] })],[n('C',0,4,{ ties: ['stop'] })]]))
    const scene = layoutScore(doc,240)
    expect(scene.ties).toHaveLength(2)
    expect(scene.ties.every((t) => t.fromEventId === 'P1:m0:e0' && t.toEventId === 'P1:m1:e0')).toBe(true)
  })
})
