import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import type { ConversionOptions } from '@/core/model/jianpuDocument'
import type { EditorStore } from '@/state/editorStore'
import { Button } from '@/components/ui/button'

export function TonalityForm({ store }: { store: EditorStore }) {
  const { present,configure } = useStore(store)
  const recommended: ConversionOptions = {
    selection: { partId: present.score.parts[0].id,voiceId: present.score.parts[0].voiceIds[0] ?? '1' },
    tonality: { source: 'score' },referenceTonicOctave: 4,minorBasis: 'natural-minor',accidentalPolicy: 'measure',
  }
  const [draft,setDraft] = useState<ConversionOptions>(present.options ?? recommended)
  useEffect(() => { setDraft(present.options ?? recommended) },[store,present.options]) // reset on undo or a new source
  const part = present.score.parts.find((p) => p.id === draft.selection.partId) ?? present.score.parts[0]
  const manual = draft.tonality.source === 'manual' ? draft.tonality : null
  return <form aria-label="转换设置" className="rounded-xl border border-border bg-white p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); configure(draft) }}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">声部与记谱设置</h2><p className="text-xs text-muted-foreground">1 = 主音 · 改变解释，不改变实际音高</p></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <label className="editor-field">乐器 / Part<select value={draft.selection.partId} onChange={(e) => { const p = present.score.parts.find((p) => p.id === e.target.value)!; setDraft({ ...draft,selection: { partId: p.id,voiceId: p.voiceIds[0] ?? '1' } }) }}>{present.score.parts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}</select></label>
      <label className="editor-field">旋律声部<select value={draft.selection.voiceId} onChange={(e) => setDraft({ ...draft,selection: { ...draft.selection,voiceId: e.target.value } })}>{part.voiceIds.map((id) => <option key={id} value={id}>Voice {id}</option>)}</select></label>
      <label className="editor-field">调性来源<select value={draft.tonality.source} onChange={(e) => setDraft({ ...draft,tonality: e.target.value === 'score' ? { source: 'score' } : { source: 'manual',tonic: { step: 'C',alter: 0 },mode: 'major' } })}><option value="score">跟随原谱调性</option><option value="manual">手动选择主音</option></select></label>
      <label className="editor-field">无点主音八度<select value={draft.referenceTonicOctave} onChange={(e) => setDraft({ ...draft,referenceTonicOctave: Number(e.target.value) })}>{Array.from({ length: 10 },(_,i) => <option key={i} value={i}>第 {i} 八度</option>)}</select></label>
      <label className="editor-field">小调音阶基准<select value={draft.minorBasis} onChange={(e) => setDraft({ ...draft,minorBasis: e.target.value as ConversionOptions['minorBasis'] })}><option value="natural-minor">自然小调：1 2 3…</option><option value="major-intervals">大调基准：1 2 ♭3…</option></select></label>
      <label className="editor-field">变音显示<select value={draft.accidentalPolicy} onChange={(e) => setDraft({ ...draft,accidentalPolicy: e.target.value as ConversionOptions['accidentalPolicy'] })}><option value="measure">小节内生效并还原</option><option value="explicit">逐音显示，无沿用</option></select></label>
      {manual && <>
        <label className="editor-field">主音音名<select value={manual.tonic.step} onChange={(e) => setDraft({ ...draft,tonality: { ...manual,tonic: { ...manual.tonic,step: e.target.value as typeof manual.tonic.step } } })}>{['C','D','E','F','G','A','B'].map((step) => <option key={step}>{step}</option>)}</select></label>
        <label className="editor-field">主音升降<select value={manual.tonic.alter} onChange={(e) => setDraft({ ...draft,tonality: { ...manual,tonic: { ...manual.tonic,alter: Number(e.target.value) } } })}><option value={-1}>降 ♭</option><option value={0}>自然</option><option value={1}>升 ♯</option></select></label>
        <label className="editor-field">调式<select value={manual.mode} onChange={(e) => setDraft({ ...draft,tonality: { ...manual,mode: e.target.value as 'major' | 'minor' } })}><option value="major">大调</option><option value="minor">小调</option></select></label>
      </>}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs leading-5 text-muted-foreground">{present.options ? '修改参数后应用；音符修改即时生效。' : '以上为建议值。请确认声部、八度和记法，再启用编辑。'}</p><Button type="submit">{present.options ? '应用调性设置' : '启用简谱编辑'}</Button></div>
  </form>
}
