import { Check, FileMusic, Info, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ImportedScore } from '@/adapters/import/types'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
}

export function ImportedFile({ file, onRemove, compact = false }: { file: ImportedScore; onRemove: () => void; compact?: boolean }) {
  if (compact) return <section aria-label="已导入的文件" className="min-w-0 [overflow-wrap:anywhere] rounded-xl border border-border bg-white p-4">
    <div className="flex items-start gap-3"><FileMusic className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0 flex-1"><h3 className="break-all text-sm font-semibold">{file.fileName}</h3><p className="mt-1 text-xs text-muted-foreground">{file.title || '未命名乐谱'}</p></div><span role="status" className="shrink-0 text-xs text-primary">文件已读取</span><Button variant="ghost" size="icon" onClick={onRemove} aria-label="移除文件"><X aria-hidden="true" /></Button></div>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground"><span>{file.format.toUpperCase()} · {formatBytes(file.inputBytes)} · MusicXML {file.version || '未声明版本'}</span>{file.sourcePath && <span className="break-all">{file.sourcePath}</span>}<span>原谱只读 · 更换文件将清空编辑</span></div>
    {file.warnings.length > 0 && <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{file.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
  </section>
  return (
    <section aria-label="已导入的文件" className="min-w-0 [overflow-wrap:anywhere] rounded-xl border border-border bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-2 text-sm font-medium text-primary" role="status">
        <span className="flex size-5 items-center justify-center rounded-full bg-primary/10"><Check className="size-3.5" aria-hidden="true" /></span>
        文件已读取
      </div>
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-muted p-3"><FileMusic className="size-6 text-muted-foreground" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <h3 className="break-all text-base font-semibold">{file.fileName}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{file.title || '文件中未提供乐曲标题'}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onRemove} aria-label="移除文件"><X aria-hidden="true" /></Button>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-muted-foreground">文件格式</dt><dd className="mt-1.5 font-mono uppercase">{file.format}</dd></div>
        <div><dt className="text-xs text-muted-foreground">文件大小</dt><dd className="mt-1.5 font-mono">{formatBytes(file.inputBytes)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">MusicXML 版本</dt><dd className="mt-1.5 font-mono">{file.version || '未声明'}</dd></div>
        {file.sourcePath && <div className="col-span-full"><dt className="text-xs text-muted-foreground">压缩包内的主乐谱</dt><dd className="mt-1.5 break-all font-mono text-xs leading-5">{file.sourcePath} <span className="text-muted-foreground">· {formatBytes(file.xmlBytes)}</span></dd></div>}
      </dl>
      {file.warnings.length > 0 && <ul className="mt-5 space-y-2 text-sm text-muted-foreground">{file.warnings.map((warning) => <li key={warning} className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{warning}</span></li>)}</ul>}
      <p className="mt-5 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">原始文件保留不变。请在下方确认声部与记谱设置；解析或转换问题会单独提示。</p>
    </section>
  )
}
