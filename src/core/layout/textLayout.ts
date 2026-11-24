export type TextMeasure = (text: string,size: number,weight: number) => number
export interface HeaderLine { text: string; size: number; weight: number; kind: 'title' | 'subtitle'; y: number }
// A deterministic conservative fallback for non-browser consumers. The app injects
// actual SVG font metrics; no canvas/DOM dependency enters the core.
export const conservativeMeasure: TextMeasure = (text,size) => Array.from(text).length*size*1.2
export function wrapText(text: string,width: number,size: number,weight: number,measure: TextMeasure): string[] {
  const segments = Array.from(new Intl.Segmenter(undefined,{ granularity: 'grapheme' }).segment(text),(s) => s.segment)
  const lines: string[] = []
  let start = 0
  while (start < segments.length) {
    let low = start+1, high = start+1, end = start
    // Grow locally rather than repeatedly measuring half the remaining document.
    // A long title must not cause quadratic font shaping work.
    while (high < segments.length && measure(segments.slice(start,high).join(''),size,weight) <= width) {
      low = high; high = Math.min(segments.length,start+(high-start)*2)
    }
    while (low <= high) {
      const middle = Math.floor((low+high)/2)
      if (measure(segments.slice(start,middle).join(''),size,weight) <= width) { end = middle; low = middle+1 } else high = middle-1
    }
    if (end === start) throw new Error('标题中的单个字符超过可用纸张宽度。')
    lines.push(segments.slice(start,end).join('')); start = end
  }
  return lines
}
export function headerLines(title: string,subtitle: string,width: number,measure: TextMeasure): Omit<HeaderLine,'y'>[] {
  if (title.length+subtitle.length > 100_000) throw new Error('标题及声部信息超过排版限额（100000 字符），请缩短元数据后导出。')
  const lines: Omit<HeaderLine,'y'>[] = []
  for (const [kind,text,initial,min,preferred] of [['title',title,21,16,3],['subtitle',subtitle,11,10,4]] as const) {
    const weight = kind === 'title' ? 600 : 400
    let size: number = initial, wrapped = wrapText(text,width,size,weight,measure)
    while (wrapped.length > preferred && size > min) { size--; wrapped = wrapText(text,width,size,weight,measure) }
    lines.push(...wrapped.map((text) => ({ text,size,weight,kind })))
  }
  return lines
}
