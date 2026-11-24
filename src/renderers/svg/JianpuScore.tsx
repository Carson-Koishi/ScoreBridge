import { useEffect, useMemo, useRef, useState } from 'react'
import type { JianpuDocument } from '@/core/model/jianpuDocument'
import { layoutScore } from '@/core/layout/layoutScore'
import { ScoreGraphics } from './ScoreGraphics'

export function JianpuScore({ score,selectedId,onSelect }: { score: JianpuDocument; selectedId: string | null; onSelect: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [width,setWidth] = useState(600)
  useEffect(() => {
    const element = host.current!
    const update = () => { if (element.clientWidth) setWidth(element.clientWidth) }
    update()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(element)
    return () => observer?.disconnect()
  },[])
  const scene = useMemo(() => layoutScore(score,width),[score,width])
  return <div ref={host} className="min-w-0 overflow-x-auto" data-testid="jianpu-scroll">
    <svg role="group" aria-label="可编辑简谱" data-testid="jianpu-score" width={scene.width} height={scene.height} viewBox={`0 0 ${scene.width} ${scene.height}`} className="block bg-white">
      <title>{score.title || '简谱'}，点击音符或用 Tab 选择并按回车</title>
      <ScoreGraphics scene={scene} selectedId={selectedId} onSelect={onSelect} />
    </svg>
  </div>
}
