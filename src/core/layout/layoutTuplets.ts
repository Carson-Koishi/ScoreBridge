import type { JianpuTuplet } from '../model/jianpuDocument'
import type { PlacedEvent, PlacedMeasure } from './layoutScore'

export interface PlacedTuplet {
  id: string; actualNotes: number; eventIds: string[]
  x1: number; x2: number; y: number
  continuation: boolean; continued: boolean
}
/** Recompute brackets from final page/row positions, including split groups. */
export function layoutTuplets(groups: readonly JianpuTuplet[], measures: readonly PlacedMeasure[]): PlacedTuplet[] {
  const positions = new Map(measures.flatMap(bar => bar.events.map(placed => [placed.event.eventId, { placed, bar }] as const)))
  const result: PlacedTuplet[] = []
  for (const group of groups) {
    let segment: { bar: PlacedMeasure; events: PlacedEvent[]; first: number; last: number } | undefined
    const flush = () => {
      if (!segment) return
      const events = segment.events
      const upper = Math.max(0, ...events.map(p => p.event.kind === 'note' ? p.event.octaveShift : 0))
      result.push({ id: group.id, actualNotes: group.actualNotes, eventIds: events.map(p => p.event.eventId),
        x1: events[0].x - 14, x2: events[events.length - 1].x + 14, y: events[0].y - 64 - upper * 7,
        continuation: segment.first !== 0, continued: segment.last !== group.eventIds.length - 1 })
    }
    group.eventIds.forEach((id, index) => {
      const position = positions.get(id)
      if (!position) return // Other pages own these members.
      if (!segment || position.bar !== segment.bar) {
        flush(); segment = { bar: position.bar, events: [], first: index, last: index }
      }
      segment.events.push(position.placed); segment.last = index
    })
    flush()
  }
  return result
}
