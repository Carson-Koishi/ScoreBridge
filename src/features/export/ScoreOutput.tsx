import { withTextMeasure } from '@/renderers/svg/measureText'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { JianpuDocument } from '@/core/model/jianpuDocument'
import { paginateScore } from '@/core/layout/paginateScore'
import { JianpuScore } from '@/renderers/svg/JianpuScore'
import { PrintablePage } from '@/renderers/svg/PrintablePage'
import { createExportFile } from '@/adapters/export/exportScore'
import { downloadArtifact } from '@/adapters/export/download'
import { Button } from '@/components/ui/button'

export function ScoreOutput({ score,fileName,selectedId,onSelect,blockedReason }: { score: JianpuDocument; fileName: string; selectedId: string | null; onSelect: (id: string) => void; blockedReason?: string }) {
  const [preview,setPreview] = useState(false), [fit,setFit] = useState(true), [scale,setScale] = useState<2 | 3>(2)
  const [busy,setBusy] = useState(false), [message,setMessage] = useState(''), [error,setError] = useState('')
  const active = useRef<AbortController | null>(null)
  const paged = useMemo(() => { try { return { value: withTextMeasure((measure) => paginateScore(score,measure)),error: '' } } catch (e) { return { value: null,error: e instanceof Error ? e.message : '分页失败。' } } },[score])
  useEffect(() => {
    active.current?.abort(); active.current = null; setBusy(false); setMessage(''); setError('')
    return () => { active.current?.abort(); active.current = null }
  },[score])
  const cancel = () => { active.current?.abort(); active.current = null; setBusy(false); setMessage('导出已取消。') }
  const run = async (format: 'pdf' | 'png') => {
    if (!paged.value || blockedReason || active.current) return
    const controller = new AbortController(); active.current = controller; setBusy(true); setError('')
    try {
      const result = await createExportFile(paged.value,format,fileName,{ scale,signal: controller.signal,onProgress: (page,total) => { if (active.current === controller) setMessage(`正在生成 ${page} / ${total} 页…`) } })
      if (active.current !== controller || controller.signal.aborted) return
      downloadArtifact(result); setMessage(`已生成 ${result.pageCount} 页，下载已开始。`)
    } catch (e) {
      if (active.current === controller && !controller.signal.aborted) { setMessage(''); setError(e instanceof Error ? e.message : '导出失败，请重试。') }
    } finally { if (active.current === controller) { active.current = null; setBusy(false) } }
  }
  const reason = blockedReason || paged.error
  return <div className="min-w-0">
    <div className="space-y-3 border-b p-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" aria-pressed={!preview} onClick={() => setPreview(false)}>编辑视图</Button>
        <Button variant="outline" aria-pressed={preview} disabled={!paged.value} onClick={() => setPreview(true)}>分页预览</Button>
        <Button disabled={!!reason || busy} onClick={() => void run('pdf')}>导出 PDF</Button>
        <Button disabled={!!reason || busy} onClick={() => void run('png')}>导出 PNG</Button>
        {busy && <Button variant="outline" onClick={cancel}>取消导出</Button>}
      </div>
      <label className="flex flex-wrap items-center gap-2 text-xs">导出分辨率 <select aria-label="导出分辨率" value={scale} disabled={busy} onChange={(e) => setScale(Number(e.target.value) as 2 | 3)}><option value="2">2× · 1588 × 2246 px</option><option value="3">3× · 2382 × 3369 px</option></select></label>
      <p className="text-xs text-muted-foreground">A4 · {paged.value?.pages.length ?? 0} 页 · PDF 为高清图像；多页 PNG 打包为 ZIP。</p>
      {preview && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={fit} onChange={(e) => setFit(e.target.checked)} />适合面板宽度</label>}
      {reason && <p className="text-xs text-amber-900">{reason}</p>}
      {message && <p role="status" className="text-xs">{message}</p>}
      {error && <p role="alert" className="text-sm text-red-700">导出失败：{error}</p>}
    </div>
    {preview && paged.value ? <div className="max-h-[75vh] overflow-auto bg-slate-100 p-2" aria-label="简谱分页预览">{paged.value.pages.map((page) => <div className="mb-3 bg-white shadow" style={{ width: fit ? '100%' : page.width }} key={page.number}><PrintablePage document={paged.value!} page={page} selectedId={selectedId} onSelect={onSelect} fit={fit} /></div>)}</div> : <JianpuScore score={score} selectedId={selectedId} onSelect={onSelect} />}
  </div>
}
