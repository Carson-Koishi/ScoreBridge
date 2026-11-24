import type { ImportedScore } from '@/adapters/import/types'
import { useEffect, useMemo } from 'react'
import { useStore } from 'zustand'
import { Undo2, Redo2, LockKeyhole, Pencil } from 'lucide-react'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { createEditorStore, type EditorStore } from '@/state/editorStore'
import { OriginalScoreView } from '@/adapters/osmd/OriginalScoreView'
import { ScoreOutput } from '@/features/export/ScoreOutput'
import { Button } from '@/components/ui/button'
import { TonalityForm } from './TonalityForm'
import { NoteInspector } from './NoteInspector'
import type { ScoreDiagnostic } from '@/core/model/scoreDocument'

function DiagnosticList({ items }: { items: readonly ScoreDiagnostic[] }) {
  if (!items.length) return null
  return <ul aria-label="乐谱诊断" className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-950">{items.map((item,i) => <li key={`${item.code}:${i}`}><span className="font-medium">{item.severity === 'warning' ? '提示' : '无法转换'}</span> · {item.message}{item.source && <span className="ml-2 text-amber-800">（{item.source.partId} / 小节 {item.source.measureNumber}）</span>}</li>)}</ul>
}
function EditorSession({ file,store,diagnostics }: { file: ImportedScore; store: EditorStore; diagnostics: readonly ScoreDiagnostic[] }) {
  const { present,past,future,conversion,select,undo,redo } = useStore(store)
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) store.getState().redo(); else store.getState().undo() }
      if (e.key.toLowerCase() === 'y') { e.preventDefault(); store.getState().redo() }
    }
    window.addEventListener('keydown',shortcut)
    return () => window.removeEventListener('keydown',shortcut)
  },[store])
  return <section className="mt-6 min-w-0 [overflow-wrap:anywhere] space-y-4" aria-label="乐谱编辑器">
    <TonalityForm store={store} />
    <DiagnosticList items={[...diagnostics,...conversion?.diagnostics ?? []]} />
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-2" data-testid="score-columns">
      <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-white" aria-label="原谱参考">
        <div className="score-panel-heading"><h2><LockKeyhole size={15} aria-hidden="true" />原始五线谱</h2><span>只读参考 · 不随编辑改变</span></div>
        <OriginalScoreView document={file.document} />
      </section>
      <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-white" aria-label="简谱编辑">
        <div className="score-panel-heading"><h2><Pencil size={15} aria-hidden="true" />简谱工作副本</h2><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label="撤销" title="撤销 Ctrl+Z" disabled={!past.length} onClick={undo}><Undo2 size={17} /></Button><Button variant="ghost" size="icon" aria-label="重做" title="重做 Ctrl+Shift+Z / Ctrl+Y" disabled={!future.length} onClick={redo}><Redo2 size={17} /></Button></div></div>
        {conversion?.status === 'ok' ? <>
          <p className="border-b border-border px-5 py-3 text-xs text-muted-foreground">{conversion.value.title || '未命名乐谱'} · {present.options?.minorBasis === 'natural-minor' ? '小调以自然小调为基准' : '大小调均以大调音程为基准'} · 无点主音八度 {present.options?.referenceTonicOctave}</p>
          <ScoreOutput score={conversion.value} fileName={file.fileName} selectedId={present.selectedId} onSelect={select} blockedReason={conversion.diagnostics.some((d) => d.code === 'MEASURE_LENGTH_MISMATCH') ? '请先校正欠拍或超拍小节，再导出。' : undefined} />
        </> : <div className="flex min-h-56 items-center justify-center p-7 text-center text-sm leading-7 text-muted-foreground">{conversion ? '当前设置无法生成简谱。请检查上方诊断，调整声部或调性，或撤销最近修改。' : '确认上方声部与记谱设置，启用简谱编辑。'}</div>}
        <NoteInspector store={store} />
      </section>
    </div>
    <p className="text-xs leading-6 text-muted-foreground">修改仅保存在当前页面，刷新或更换文件会清空。原始文件不会被覆盖；可导出 PDF/PNG；尚不支持保存可恢复的编辑工程。</p>
  </section>
}
export function EditorWorkspace({ file }: { file: ImportedScore }) {
  const session = useMemo(() => {
    const parsed = parseMusicXml(file.document)
    return { parsed,store: parsed.status === 'ok' ? createEditorStore(parsed.value) : null }
  },[file])
  if (!session.store) return <div className="mt-6 min-w-0 [overflow-wrap:anywhere] space-y-4"><DiagnosticList items={session.parsed.diagnostics} /><section className="rounded-xl border border-border bg-white"><h2 className="p-5 text-sm font-semibold">原始五线谱 · 只读参考</h2><OriginalScoreView document={file.document} /></section></div>
  return <EditorSession file={file} store={session.store} diagnostics={session.parsed.diagnostics} />
}

