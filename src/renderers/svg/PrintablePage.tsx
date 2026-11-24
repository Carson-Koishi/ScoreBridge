import type { PagedScore, ScorePage } from '@/core/layout/paginateScore'
import { ScoreGraphics } from './ScoreGraphics'

export function PrintablePage({ document,page,selectedId,onSelect,fit = false }: { document: PagedScore; page: ScorePage; selectedId?: string | null; onSelect?: (id: string) => void; fit?: boolean }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={page.width} height={page.height} viewBox={`0 0 ${page.width} ${page.height}`} role={onSelect ? 'group' : 'img'} aria-label={`简谱第 ${page.number} 页，共 ${page.total} 页`} data-testid="print-page" data-page={page.number} style={fit ? { display: 'block',width: '100%',height: 'auto' } : undefined}>
    <title>{`${document.title} · 第 ${page.number} 页`}</title>
    <rect width={page.width} height={page.height} fill="white" />
    <g fontFamily="'Segoe UI', 'Microsoft YaHei', sans-serif" fill="#202a3a">
      {page.header.map((line,i) => <text key={i} data-header={line.kind} x={line.kind === 'title' ? 397 : 40} y={line.y} textAnchor={line.kind === 'title' ? 'middle' : 'start'} fontSize={line.size} fontWeight={line.weight} xmlSpace="preserve">{line.text}</text>)}
      <line x1={36} x2={758} y1={page.musicTop-8} y2={page.musicTop-8} stroke="#d5dae3" />
      <text x={36} y={1090} fontSize={10} fill="#617087">ScoreBridge · 简谱工作副本</text>
      <text x={758} y={1090} fontSize={11} textAnchor="end" fill="#617087">{page.number} / {page.total}</text>
    </g>
    <ScoreGraphics scene={page} selectedId={selectedId} onSelect={onSelect} />
  </svg>
}
