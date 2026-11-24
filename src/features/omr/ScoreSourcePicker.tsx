import { useEffect, useRef, useState } from 'react'
import { readScorePdf, type ScorePdf } from '@/adapters/import/readScorePdf'
import { Button } from '@/components/ui/button'

export function ScoreSourcePicker({ onChange }: { onChange: (file: File | null) => void }) {
  const [pages, setPages] = useState(0)
  const [page, setPage] = useState(1)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const session = useRef<ScorePdf | null>(null)
  const fileTask = useRef<AbortController | null>(null)
  const renderTask = useRef<AbortController | null>(null)
  const generation = useRef(0)
  const callback = useRef(onChange)
  callback.current = onChange
  function stop() {
    generation.current++
    renderTask.current?.abort(); fileTask.current?.abort()
    void session.current?.close().catch(() => {})
    session.current = null
  }
  useEffect(() => () => stop(), [])

  async function renderPage(pdf: ScorePdf, selected: number) {
    const token = ++generation.current
    renderTask.current?.abort()
    const task = new AbortController(); renderTask.current = task
    setBusy(true); setError(''); setPage(selected); callback.current(null)
    try {
      const image = await pdf.render(selected, task.signal)
      if (token === generation.current) callback.current(image)
    } catch (failure) {
      if (token === generation.current) setError(failure instanceof Error ? failure.message : '页面渲染失败，请重新选择。')
    } finally { if (token === generation.current) setBusy(false) }
  }

  async function choose(file?: File) {
    if (!file) return
    stop(); setPages(0); setName(file.name); setPage(1); setError(''); setBusy(false); callback.current(null)
    if (!/\.pdf$/i.test(file.name)) { callback.current(file); return }
    const token = generation.current
    const task = new AbortController(); fileTask.current = task; setBusy(true)
    try {
      const pdf = await readScorePdf(file, task.signal)
      if (token !== generation.current) { await pdf.close(); return }
      session.current = pdf; setPages(pdf.pages)
      await renderPage(pdf, 1)
    } catch (failure) {
      if (token === generation.current) { setError(failure instanceof Error ? failure.message : 'PDF 读取失败。'); setBusy(false) }
    }
  }

  return <div className="space-y-2">
    <label className="space-y-2 text-sm font-medium">1. 原始谱图或 PDF<input className="block w-full rounded border border-border p-2 text-xs" type="file" accept=".png,.jpg,.jpeg,.pdf" aria-label="原始谱图" onChange={e => { void choose(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
    {pages > 0 && <label className="block text-xs">PDF 页码（共 {pages} 页）<select aria-label="PDF 页码" className="ml-2 rounded border p-1" value={page} onChange={e => { if (session.current) void renderPage(session.current, Number(e.target.value)) }}>{Array.from({ length: pages }, (_, i) => <option key={i} value={i + 1}>第 {i + 1} 页</option>)}</select></label>}
    {busy && <div className="flex items-center gap-2 text-xs" role="status">正在准备 PDF 页面…<Button variant="ghost" size="sm" onClick={() => { stop(); setBusy(false); setPages(0); setError('已取消，请重新选择文件。'); callback.current(null) }}>取消 PDF 读取</Button></div>}
    {name && <p className="break-all text-xs text-muted-foreground">{name}</p>}
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    <p className="text-xs text-muted-foreground">图片最多 10 MiB；PDF 最多 20 MiB、50 页，每次校对所选的一页。</p>
  </div>
}
