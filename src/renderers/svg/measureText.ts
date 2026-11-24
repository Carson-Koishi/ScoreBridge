import type { TextMeasure } from '@/core/layout/textLayout'
export const SCORE_FONT = "'Segoe UI', 'Microsoft YaHei', sans-serif"
export function withTextMeasure<T>(run: (measure: TextMeasure) => T): T {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  const text = document.createElementNS(svg.namespaceURI,'text') as SVGTextElement
  svg.setAttribute('width','0'); svg.setAttribute('height','0')
  svg.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0'
  text.setAttribute('font-family',SCORE_FONT); text.setAttribute('xml:space','preserve')
  svg.append(text); document.body.append(svg)
  const cache = new Map<string,number>()
  try { return run((value,size,weight) => {
    const key = `${size}:${weight}:${value}`
    const found = cache.get(key); if (found !== undefined) return found
    text.textContent = value; text.setAttribute('font-size',String(size)); text.setAttribute('font-weight',String(weight))
    const box = text.getBBox()
    const width = Math.max(text.getComputedTextLength(),box.width+Math.abs(box.x))
    cache.set(key,width); return width
  }) } finally { svg.remove() }
}
