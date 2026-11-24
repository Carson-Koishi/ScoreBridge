import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import type { ImportedScore } from '@/adapters/import/types'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { OriginalScoreView } from '@/adapters/osmd/OriginalScoreView'
import { ScoreSourcePicker } from './ScoreSourcePicker'

/** File-level handoff for existing OMR tools; this view never performs recognition. */
export function RecognitionReview({ onAccept, onClose }: { onAccept: (file: File) => void; onClose: () => void }) {
  const [image, setImage] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [imageReady, setImageReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [imageError, setImageError] = useState('')
  const [score, setScore] = useState<ImportedScore | null>(null)
  const [source, setSource] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [renderStatus, setRenderStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const generation = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const parsed = useMemo(() => score ? parseMusicXml(score.document) : null, [score])

  useEffect(() => () => { generation.current++; controller.current?.abort() }, [])
  useEffect(() => {
    if (!image) { setUrl(''); return }
    const next = URL.createObjectURL(image)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [image])

  function chooseImage(file: File | null) {
    setConfirmed(false); setImageReady(false); setImageError(''); setImage(null); setZoom(1)
    if (!file) return
    if (!/\.(png|jpe?g)$/i.test(file.name) || !['image/png', 'image/jpeg', ''].includes(file.type)) {
      setImageError('请选择 PNG 或 JPG 原始谱图。PDF 请先导出需要校对的页面图片。'); return
    }
    if (!file.size || file.size > 10 * 1024 * 1024) {
      setImageError('原始谱图不能为空，且不能超过 10 MiB。'); return
    }
    setImage(file)
  }

  async function chooseScore(file?: File) {
    if (!file) return
    const token = ++generation.current
    controller.current?.abort()
    const task = new AbortController()
    controller.current = task
    setConfirmed(false); setRenderStatus('loading'); setScore(null); setSource(null); setError(''); setReading(true)
    try {
      const result = await readScoreFile(file, { signal: task.signal })
      if (token !== generation.current) return
      if (result.status === 'ok') { setScore(result.value); setSource(file) }
      else if (result.error.code !== 'CANCELLED') setError(`${result.error.message} ${result.error.hint}`)
    } catch {
      if (token === generation.current) setError('读取识谱结果失败，请重新选择文件。')
    } finally {
      if (token === generation.current) setReading(false)
    }
  }

  const canAccept = imageReady && renderStatus === 'ready' && parsed?.status === 'ok' && !!source && confirmed && !reading
  return <section className="space-y-5 rounded-xl border border-border bg-white p-5 sm:p-7" aria-label="识谱结果校对">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">对照谱图，确认识谱结果</h2><Button variant="outline" onClick={onClose}>放弃校对并返回</Button></div>
    <p className="text-sm leading-7 text-muted-foreground">用于校对其他识谱工具生成的 MusicXML。请同时选择原始谱图和对应结果；这里暂不自动识别图片。文件仅在浏览器本地读取。</p>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <ScoreSourcePicker onChange={chooseImage} />
      <label className="space-y-2 text-sm font-medium">2. 对应的识谱结果（MusicXML/MXL）<input className="block w-full rounded border border-border p-2 text-xs" type="file" accept=".xml,.musicxml,.mxl" aria-label="识谱结果文件" onChange={e => { void chooseScore(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
    </div>
    {reading && <p role="status">正在检查识谱结果…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {imageError && <p role="alert" className="text-sm text-destructive">{imageError}</p>}
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
      <section className="min-w-0 overflow-hidden rounded-lg border border-border"><h3 className="border-b border-border p-3 text-sm font-medium">原始谱图{image && <span className="ml-2 break-all text-xs text-muted-foreground">{image.name}</span>}</h3>
        {url && <label className="flex items-center gap-3 border-b border-border p-3 text-xs">原图缩放<input aria-label="原图缩放" type="range" min="1" max="4" step="0.25" value={zoom} onChange={e => setZoom(Number(e.target.value))} />{Math.round(zoom * 100)}%</label>}
        {url ? <div className="max-h-[680px] overflow-auto p-3"><img key={url} src={url} alt="待校对的原始谱图" className="h-auto" style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} onLoad={e => {
          if (e.currentTarget.naturalWidth * e.currentTarget.naturalHeight > 24_000_000) { setImageError('图片超过 2400 万像素，请缩小后再校对。'); setImageReady(false) }
          else setImageReady(true)
        }} onError={() => { setImageError('图片损坏或无法显示，请重新选择。'); setImageReady(false); setConfirmed(false) }} /></div> : <p className="p-8 text-sm text-muted-foreground">请选择原始谱图。</p>}
      </section>
      <section className="min-w-0 overflow-hidden rounded-lg border border-border"><h3 className="border-b border-border p-3 text-sm font-medium">识别出的五线谱{score && <span className="ml-2 break-all text-xs text-muted-foreground">{score.fileName}</span>}</h3>
        {score ? <OriginalScoreView key={generation.current} document={score.document} onStatusChange={setRenderStatus} /> : <p className="p-8 text-sm text-muted-foreground">请选择对应的识谱结果。</p>}
      </section>
    </div>
    {score?.warnings.map((warning, i) => <p className="text-sm text-amber-900" key={i}>{warning}</p>)}
    {!!parsed?.diagnostics.length && <ul aria-label="识谱结果诊断" className="rounded bg-amber-50 p-4 text-sm leading-7">{parsed.diagnostics.map((d, i) => <li key={i}>{d.message}{d.source && `（${d.source.partId} / 小节 ${d.source.measureNumber}）`}</li>)}</ul>}
    {parsed && parsed.status !== 'ok' && <p role="alert" className="text-sm text-destructive">当前识谱结果无法解析，请在识谱工具中修正后重新导入。</p>}
    <p className="text-sm leading-7 text-muted-foreground">请核对音符、休止符、小节线、调号和拍号，尤其注意弱起小节及漏音、多音。程序不会自动判断这两个文件是否对应。当前编辑器无法增删音符；有漏音或多音时，请先在识谱工具中修正。确认后仍需选择声部和调性，并通过简谱转换校验。</p>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} disabled={!imageReady || renderStatus !== 'ready' || parsed?.status !== 'ok' || reading} onChange={e => setConfirmed(e.target.checked)} />我已对照原图核对识谱结果，继续选择声部和调性</label>
    <Button disabled={!canAccept} onClick={() => { if (canAccept && source) onAccept(source) }}>确认并进入简谱编辑</Button>
    <p className="text-xs text-muted-foreground">原始文件不会被覆盖；校对图片仅供本次查看，返回或刷新后需要重新选择。</p>
  </section>
}
