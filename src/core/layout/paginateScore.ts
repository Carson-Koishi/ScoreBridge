import type { JianpuDocument } from '../model/jianpuDocument'
import { layoutScore, type PlacedEvent, type PlacedMeasure, type ScoreScene } from './layoutScore'
import { conservativeMeasure,headerLines,type HeaderLine,type TextMeasure } from './textLayout'
import { layoutTuplets } from './layoutTuplets'
export interface ScorePage extends ScoreScene { number: number; total: number; header: HeaderLine[]; musicTop: number }
export interface PagedScore { title: string; pages: ScorePage[]; subtitle: string }
export const PAPER = { width: 794,height: 1123,margin: 36,top: 110,bottom: 1063,maxPages: 100 } as const

/** Fixed paper coordinates, independent of viewport and export resolution. */
export function paginateScore(score: JianpuDocument,measureText: TextMeasure = conservativeMeasure): PagedScore {
  if (!score.measures.some((m) => m.events.length)) throw new Error('当前声部没有可导出的音符或休止符。')
  const contentWidth = PAPER.width-2*PAPER.margin
  const title = score.title || '未命名乐谱', { options } = score
  const subtitle = `${options.selection.partId} / Voice ${options.selection.voiceId} · 无点主音八度 ${options.referenceTonicOctave} · ${options.minorBasis === 'natural-minor' ? '自然小调基准' : '大调音程基准'} · ${options.accidentalPolicy === 'measure' ? '变音小节内有效' : '变音逐音标记'}`
  const raw = layoutScore(score,contentWidth)
  const fragments: PlacedMeasure[] = []
  for (const bar of raw.measures) {
    let cursor = 36, events: PlacedEvent[] = [], fragment = 0, previousEnd = 36
    const flush = (continued: boolean) => {
      fragments.push({ ...bar,id: `${bar.id}:f${fragment}`,x: 0,y: 0,width: Math.max(150,cursor+8),continuation: fragment > 0,continued,events })
      fragment++; events = []; cursor = 36
    }
    for (const placed of bar.events) {
      const localX = placed.x-bar.x
      const gap = Math.max(0,localX-previousEnd)
      if (events.length && cursor+gap+placed.width+8 > contentWidth) flush(true)
      if (cursor+gap+placed.width+8 > contentWidth) throw new Error('单个音符的排版宽度超过纸张范围。')
      events.push({ ...placed,x: cursor+gap,y: placed.y-bar.y })
      cursor += gap+placed.width
      previousEnd = localX+placed.width
    }
    flush(false)
  }
  const pages: ScorePage[] = []
  const newPage = () => {
    if (pages.length >= PAPER.maxPages) throw new Error(`乐谱超过 ${PAPER.maxPages} 页，请拆分原谱后导出。`)
    const page: ScorePage = { number: pages.length+1,total: 0,width: PAPER.width,height: PAPER.height,measures: [],ties: [],header: [],musicTop: PAPER.top }
    pages.push(page)
    return page
  }
  let page = newPage(), x: number = PAPER.margin, y: number = PAPER.top, rowHeight = 0
  // Flow all metadata, including arbitrarily long unbroken strings, before music.
  // Exceptionally long metadata continues on additional pages, never ellipsizes.
  let headerY: number = PAPER.margin
  for (const line of headerLines(title,subtitle,contentWidth-8,measureText)) {
    if (headerY+line.size*1.5 > PAPER.bottom-20) { page = newPage(); headerY = PAPER.margin }
    page.header.push({ ...line,y: headerY+line.size }); headerY += line.size*1.5
    page.musicTop = Math.max(PAPER.top,headerY+20)
  }
  y = page.musicTop
  const positions = new Map<string,{ placed: PlacedEvent; page: ScorePage }>()
  for (const bar of fragments) {
    if (x > PAPER.margin && x+bar.width > PAPER.width-PAPER.margin) { x = PAPER.margin; y += rowHeight; rowHeight = 0 }
    if (y+bar.height > PAPER.bottom) { page = newPage(); x = PAPER.margin; y = PAPER.top; rowHeight = 0 }
    if (y+bar.height > PAPER.bottom) throw new Error('音符高度超过单页可用区域。')
    const placed = { ...bar,x,y,events: bar.events.map((p) => ({ ...p,x: p.x+x,y: p.y+y })) }
    page.measures.push(placed)
    for (const event of placed.events) positions.set(event.event.eventId,{ placed: event,page })
    x += bar.width; rowHeight = Math.max(rowHeight,bar.height)
  }
  const curve = (x1: number,y1: number,x2: number,y2: number) => `M ${x1} ${y1} Q ${(x1+x2)/2} ${Math.min(y1,y2)-22} ${x2} ${y2}`
  for (const tie of score.ties) {
    const from = positions.get(tie.fromEventId), to = positions.get(tie.toEventId)
    if (!from || !to) throw new Error('延音线端点缺失，不能导出不完整乐谱。')
    const tieY = (p: PlacedEvent) => p.y-28-(p.event.kind === 'note' ? Math.max(0,p.event.octaveShift)*7 : 0)
    const y1 = tieY(from.placed), y2 = tieY(to.placed)
    if (from.page === to.page && from.placed.y === to.placed.y) from.page.ties.push({ ...tie,path: curve(from.placed.x,y1,to.placed.x,y2) })
    else {
      from.page.ties.push({ ...tie,path: curve(from.placed.x,y1,PAPER.width-PAPER.margin,y1) })
      to.page.ties.push({ ...tie,path: curve(PAPER.margin,y2,to.placed.x,y2) })
    }
  }
  for (const current of pages) {
    current.total = pages.length
    current.tuplets = layoutTuplets(score.tuplets ?? [],current.measures)
  }
  return { title,pages,subtitle }
}
