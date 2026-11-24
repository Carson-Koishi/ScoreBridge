import type { JianpuEvent } from '@/core/model/jianpuDocument'

export const accidentalGlyph = (alter: number) => ({ '-2': '𝄫','-1': '♭',0: '',1: '♯',2: '𝄪' })[alter] ?? ''
const signs = { 'double-flat': '𝄫',flat: '♭',natural: '♮',sharp: '♯','double-sharp': '𝄪' }
export const fractionText = (q: { numerator: number; denominator: number }) => q.denominator === 1 ? String(q.numerator) : `${q.numerator}/${q.denominator}`

export function NoteGlyph({ event }: { event: JianpuEvent }) {
  const { underlines,extensionCount,augmentationDots } = event.rhythm
  const shift = event.kind === 'note' ? event.octaveShift : 0
  return <g aria-hidden="true" fill="currentColor">
    {event.kind === 'note' && event.displayAccidental && <text x={-22} y={-9} fontSize={20} data-glyph="accidental">{signs[event.displayAccidental]}</text>}
    <text x={0} y={0} textAnchor="middle" fontSize={29} fontWeight={500} fontFamily="Arial, sans-serif" data-glyph="digit">{event.kind === 'note' ? event.degree : 0}</text>
    {Array.from({ length: Math.abs(shift) },(_,i) => <circle key={`oct${i}`} data-glyph="octave" cx={0} cy={shift > 0 ? -31-i*7 : 23+underlines*5+i*7} r={2} />)}
    {Array.from({ length: underlines },(_,i) => <line key={`line${i}`} data-glyph="underline" x1={-10} x2={10} y1={9+i*5} y2={9+i*5} stroke="currentColor" strokeWidth={1.5} />)}
    {Array.from({ length: extensionCount },(_,i) => <line key={`ext${i}`} data-glyph="extension" x1={25+i*25} x2={39+i*25} y1={-9} y2={-9} stroke="currentColor" strokeWidth={1.6} />)}
    {Array.from({ length: augmentationDots },(_,i) => <circle key={`dot${i}`} data-glyph="augmentation" cx={19+extensionCount*25+i*8} cy={-9} r={2.1} />)}
    {event.kind === 'rest' && event.durationQ.numerator / event.durationQ.denominator > 1 && <text x={0} y={46} fontSize={10} textAnchor="middle" fill="#617087">{event.rhythm.kind === 'measure-rest' ? '全小节 · ' : ''}{fractionText(event.durationQ)} 拍</text>}
  </g>
}
