import { useStore } from 'zustand'
import type { EditorStore } from '@/state/editorStore'
import type { Pitch } from '@/core/model/scoreDocument'
import { EDITABLE_TYPES } from '@/core/editing/writtenDuration'
import { fractionText } from '@/renderers/svg/NoteGlyph'

const typeNames = ['全音符','二分音符','四分音符','八分音符','十六分音符','三十二分音符','六十四分音符']
export function NoteInspector({ store }: { store: EditorStore }) {
  const { present,edit,error } = useStore(store)
  const part = present.score.parts.find((p) => p.id === present.options?.selection.partId)
  const event = part?.measures.flatMap((m) => m.events).find((e) => e.id === present.selectedId)
  const tupletBar = part?.measures.find(m => m.events.some(e => e.id === present.selectedId))?.events.some(e => e.timeModification || e.tupletMarks?.length) ?? false
  const pitch = event?.kind === 'note' ? event.pitch : null
  const changePitch = (patch: Partial<Pitch>) => { if (pitch) edit({ kind: 'pitch',pitch: { ...pitch,...patch } }) }
  return <section aria-label="音符属性" className="border-t border-border bg-[#f8faff] p-4 sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{event ? `第 ${event.source.measureNumber} 小节 · ${event.kind === 'note' ? '音符' : '休止符'}属性` : '选择一个简谱音符'}</h3>{event && <span className="font-mono text-xs text-muted-foreground">起点 {fractionText(event.onsetQ)} · 时值 {fractionText(event.durationQ)} 拍</span>}</div>
    {!event && <p className="text-xs leading-6 text-muted-foreground">点击右侧数字，或用 Tab 定位后按回车，即可修改。</p>}
    {event && <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pitch && <>
          <label className="editor-field">音名<select value={pitch.step} onChange={(e) => changePitch({ step: e.target.value as Pitch['step'] })}>{['C','D','E','F','G','A','B'].map((step) => <option key={step}>{step}</option>)}</select></label>
          <label className="editor-field">音符升降<select value={pitch.alter} onChange={(e) => changePitch({ alter: Number(e.target.value) })}><option value={-2}>重降 𝄫</option><option value={-1}>降 ♭</option><option value={0}>自然</option><option value={1}>升 ♯</option><option value={2}>重升 𝄪</option></select></label>
          <label className="editor-field">音符八度<select value={pitch.octave} onChange={(e) => changePitch({ octave: Number(e.target.value) })}>{Array.from({ length: 10 },(_,i) => <option key={i} value={i}>{i}</option>)}</select></label>
        </>}
        <label className="editor-field">音符时值<select disabled={tupletBar} value={event.written.type ?? ''} onChange={(e) => edit({ kind: 'rhythm',type: e.target.value,dots: event.written.dots })}>{event.written.type === null && <option value="">全小节休止</option>}{EDITABLE_TYPES.map((type,i) => <option key={type} value={type}>{typeNames[i]}</option>)}</select></label>
        <label className="editor-field">附点<select value={event.written.dots} disabled={tupletBar || event.written.type === null} onChange={(e) => edit({ kind: 'rhythm',type: event.written.type!,dots: Number(e.target.value) })}><option value={0}>无附点</option><option value={1}>单附点</option><option value={2}>双附点</option></select></label>
      </div>
      {tupletBar && <p className="mt-3 text-xs leading-6 text-muted-foreground">含连音组的小节暂不支持时值或附点修改；可编辑音高和八度。</p>}
      <p className="mt-3 text-xs leading-6 text-muted-foreground">时值修改会顺移本小节后续音符；欠拍或超拍会提示。延音连接的音高同步修改。</p>
    </>}
    {error && <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-sm text-destructive">{error}</p>}
  </section>
}
