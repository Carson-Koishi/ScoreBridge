import { useEffect, useRef, useState } from 'react'
import { createRenderer } from './createRenderer'

export function OriginalScoreView({ document, onStatusChange }: { document: Document; onStatusChange?: (status: 'loading' | 'ready' | 'error') => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [status,setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error,setError] = useState('')
  useEffect(() => { onStatusChange?.(status) }, [status, onStatusChange])
  useEffect(() => {
    const container = host.current!
    const mount = window.document.createElement('div')
    container.replaceChildren(mount)
    let disposed = false, loaded = false, frame = 0, lastWidth = 0
    let renderer: ReturnType<typeof createRenderer> | undefined
    setStatus('loading'); setError('')
    const render = () => {
      if (disposed || !loaded || !renderer) return
      try {
        mount.style.width = `${Math.max(520,container.clientWidth-24)}px`
        renderer.render()
        if (!mount.querySelector('svg')) throw new Error('原谱没有生成可显示的 SVG。')
        setStatus('ready')
      } catch (failure) {
        mount.replaceChildren()
        setError(failure instanceof Error ? failure.message : '原谱渲染失败。')
        setStatus('error')
      }
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      const width = container.clientWidth
      if (width === lastWidth) return
      lastWidth = width
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(render)
    })
    observer?.observe(container)
    try {
      renderer = createRenderer(mount)
      // Pass a cloned Document, never a URL or the mutable editor score.
      void renderer.load(document.cloneNode(true) as Document).then(() => {
        if (disposed) { renderer?.clear(); return }
        loaded = true; render()
      }).catch((failure: unknown) => {
        if (!disposed) {
          mount.replaceChildren(); setStatus('error')
          setError(failure instanceof Error ? failure.message : '无法读取原始五线谱。')
        }
      })
    } catch (failure) {
      setStatus('error'); setError(failure instanceof Error ? failure.message : '原谱组件初始化失败。')
    }
    return () => {
      disposed = true; observer?.disconnect(); cancelAnimationFrame(frame)
      renderer?.clear(); mount.remove()
    }
  },[document])
  return <div className="min-w-0">
    {status === 'loading' && <p role="status" className="p-6 text-sm text-muted-foreground">正在绘制原始五线谱…</p>}
    {status === 'error' && <p role="alert" className="m-5 rounded-lg bg-red-50 p-4 text-sm text-destructive">原谱显示失败：{error}</p>}
    <div ref={host} data-testid="original-score" aria-label="原始五线谱，只读" className="min-w-0 overflow-x-auto bg-white p-3" />
  </div>
}
