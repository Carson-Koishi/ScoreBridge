import type { JianpuEvent } from '@/core/model/jianpuDocument'
import type { ScoreScene } from '@/core/layout/layoutScore'
import { accidentalGlyph, fractionText, NoteGlyph } from './NoteGlyph'

export function tonalityLabel(event: JianpuEvent) {
  return `1=${event.tonality.tonic.step}${accidentalGlyph(event.tonality.tonic.alter)} · ${event.tonality.mode === 'major' ? '大调' : '小调'}`
}
function meterLabel(event: JianpuEvent) {
  return event.time?.kind === 'metered' ? event.time.groups.map((g) => `${g.beats.join('+')}/${g.beatType}`).join(' + ') : event.time?.kind === 'unmetered' ? '散拍' : ''
}
export function ScoreGraphics({ scene,selectedId = null,onSelect }: { scene: ScoreScene; selectedId?: string | null; onSelect?: (id: string) => void }) {
  return <g fontFamily="'Segoe UI', 'Microsoft YaHei', sans-serif" color="#202a3a">
    {scene.measures.map((bar) => <g key={bar.id} data-measure-id={bar.id}>
      <text x={bar.x+8} y={bar.y+18} fontSize={10} fill="#617087">{bar.number}{bar.continuation ? ' · 续' : ''}</text>
      <line x1={bar.x+bar.width-4} x2={bar.x+bar.width-4} y1={bar.y+42} y2={bar.y+bar.height-45} stroke="#b0bac9" strokeDasharray={bar.continued ? '3 4' : undefined} />
      {bar.events.length === 0 && <text x={bar.x+24} y={bar.y+75} fontSize={12} fill="#617087">此声部无音符</text>}
      {bar.events.map((placed,index) => {
        const event = placed.event, active = !!onSelect && event.eventId === selectedId
        const label = event.kind === 'note' ? `音级 ${event.degree}，${event.sourcePitch.step}${accidentalGlyph(event.sourcePitch.alter)}${event.sourcePitch.octave}` : '休止符'
        const contextChanged = index === 0 || tonalityLabel(event) !== tonalityLabel(bar.events[index-1].event)
        return <g key={event.eventId}>
          {contextChanged && <text x={placed.x-12} y={bar.y+33} fontSize={10} fill="#617087">{tonalityLabel(event)}{index === 0 && meterLabel(event) ? ` · ${meterLabel(event)}` : ''}</text>}
          <g role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined} aria-pressed={onSelect ? active : undefined}
            aria-label={onSelect ? `第 ${bar.number} 小节，第 ${index+1} 个${event.kind === 'note' ? '音符' : '休止'}，${label}，${fractionText(event.durationQ)} 拍` : undefined}
            data-event-id={event.eventId} data-degree={event.kind === 'note' ? event.degree : 0} data-octave={event.kind === 'note' ? event.octaveShift : undefined} data-duration={fractionText(event.durationQ)}
            transform={`translate(${placed.x} ${placed.y})`} className={onSelect ? 'jianpu-event' : undefined} color={active ? '#315cec' : '#202a3a'}
            onClick={onSelect ? () => onSelect(event.eventId) : undefined} onKeyDown={onSelect ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(event.eventId) } } : undefined}>
            {onSelect && <rect className="note-hitbox" x={-27} y={-43-(event.kind === 'note' ? Math.max(0,event.octaveShift)*7 : 0)} width={placed.width-5} height={100+(event.kind === 'note' ? Math.abs(event.octaveShift)*7 : 0)} rx={8} fill={active ? '#eaf0ff' : 'transparent'} stroke={active ? '#315cec' : 'transparent'} />}
            <NoteGlyph event={event} />
          </g>
        </g>
      })}
    </g>)}
    {scene.ties.map((tie,i) => <path key={`${tie.fromEventId}:${i}`} data-glyph="tie" data-from={tie.fromEventId} data-to={tie.toEventId} d={tie.path} stroke="#202a3a" strokeWidth={1.4} fill="none" pointerEvents="none" />)}
    {(scene.tuplets ?? []).map((group,i) => {
      const mid = (group.x1 + group.x2) / 2
      const gap = group.continuation ? 13 : 8
      const path = `M ${group.x1} ${group.y + (group.continuation ? 0 : 6)} V ${group.y} H ${mid - gap} M ${mid + gap} ${group.y} H ${group.x2} V ${group.y + (group.continued ? 0 : 6)}`
      return <g key={`${group.id}:${i}`} data-tuplet-id={group.id} pointerEvents="none" aria-label={`${group.actualNotes}连音${group.continuation ? '（续）' : ''}`}>
        <path data-glyph="tuplet-bracket" d={path} fill="none" stroke="#202a3a" strokeWidth={1.3} />
        <text data-glyph="tuplet-number" x={mid} y={group.y + 4} textAnchor="middle" fontSize={14} fill="#202a3a">{group.continuation ? `(${group.actualNotes})` : group.actualNotes}</text>
      </g>
    })}
  </g>
}
