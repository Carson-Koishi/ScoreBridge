import type { JianpuDocument, JianpuEvent } from '../model/jianpuDocument'
import { add, rational, subtract } from '../model/rational'
import { layoutTuplets, type PlacedTuplet } from './layoutTuplets'
export interface PlacedEvent { event: JianpuEvent; x: number; y: number; width: number }
export interface PlacedMeasure { id: string; number: string; x: number; y: number; width: number; height: number; events: PlacedEvent[]; continuation?: boolean; continued?: boolean }
export interface ScoreScene { width: number; height: number; measures: PlacedMeasure[]; ties: { fromEventId: string; toEventId: string; path: string }[]; tuplets?: PlacedTuplet[] }
export function layoutScore(score: JianpuDocument, availableWidth: number): ScoreScene {
  const margin = 24
  const notes = score.measures.flatMap((m) => m.events).filter((e) => e.kind === 'note')
  const upper = notes.reduce((max,n) => Math.max(max,n.octaveShift),0)
  const lower = notes.reduce((max,n) => Math.max(max,-n.octaveShift),0)
  const baseline = 90 + upper * 7 + (score.tuplets?.length ? 32 : 0)
  const rowHeight = baseline + 78 + lower * 7
  const drafts = score.measures.map((measure) => {
    let end = rational(0), cursor = 36
    const events = measure.events.map((event) => {
      const gap = subtract(event.onsetQ,end)
      cursor += Math.min(100,Math.max(0,gap.numerator / gap.denominator) * 25)
      const width = 70 + event.rhythm.extensionCount * 25 + event.rhythm.augmentationDots * 8
      const placed = { event,x: cursor,y: baseline,width }
      cursor += width
      end = add(event.onsetQ,event.durationQ)
      return placed
    })
    return { id: measure.id,number: measure.number,x: 0,y: 0,width: Math.max(150,cursor + 8),height: rowHeight,events }
  })
  const width = Math.max(Number.isFinite(availableWidth) ? availableWidth : 600,2 * margin + Math.max(150,...drafts.map((m) => m.width)))
  let x = margin, y = 12
  const measures = drafts.map((bar) => {
    if (x > margin && x + bar.width > width - margin) { x = margin; y += rowHeight }
    const placed = { ...bar,x,y,events: bar.events.map((p) => ({ ...p,x: p.x + x,y: p.y + y })) }
    x += bar.width
    return placed
  })
  const positions = new Map(measures.flatMap((m) => m.events).map((p) => [p.event.eventId,p]))
  const ties: ScoreScene['ties'] = []
  const curve = (x1: number,y1: number,x2: number,y2: number) => `M ${x1} ${y1} Q ${(x1+x2)/2} ${Math.min(y1,y2)-22} ${x2} ${y2}`
  for (const tie of score.ties) {
    const from = positions.get(tie.fromEventId), to = positions.get(tie.toEventId)
    if (!from || !to) continue
    const y1 = from.y - 28 - (from.event.kind === 'note' ? Math.max(0,from.event.octaveShift) * 7 : 0)
    const y2 = to.y - 28 - (to.event.kind === 'note' ? Math.max(0,to.event.octaveShift) * 7 : 0)
    if (from.y === to.y) ties.push({ ...tie,path: curve(from.x,y1,to.x,y2) })
    else {
      ties.push({ ...tie,path: curve(from.x,y1,width-margin,y1) })
      ties.push({ ...tie,path: curve(margin,y2,to.x,y2) })
    }
  }
  return { width,height: y + rowHeight + 12,measures,ties,tuplets: layoutTuplets(score.tuplets ?? [],measures) }
}
