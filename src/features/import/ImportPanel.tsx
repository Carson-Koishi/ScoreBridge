import { useRef, useState } from 'react'
import { useStore } from 'zustand'
import { ArrowUpFromLine, FileMusic, LoaderCircle, LockKeyhole, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { importStore } from '@/state/importStore'
import { ImportError } from './ImportError'
import { ImportedFile } from './ImportedFile'

export function ImportPanel({ compact = false }: { compact?: boolean }) {
  const { status, file, error, pendingName, importFiles, cancel, clear } = useStore(importStore)
  const input = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [dragging, setDragging] = useState(false)
  const chooseFile = () => input.current?.click()

  return (
    <div className={cn('min-w-0 space-y-5',compact && 'import-compact')}>
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_4px_24px_-16px_#202a3a30]" aria-labelledby="import-title">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-5 sm:px-7">
          <h2 id="import-title" className="flex items-center gap-2.5 text-base font-semibold"><Plus className="size-4 text-primary" aria-hidden="true" />导入乐谱</h2>
          <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground">MAX 10 MiB</span>
        </div>
        <div className="p-4 sm:p-6">
          <div
            role="region"
            aria-label="拖放乐谱文件"
            className={cn('drop-zone relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed px-5 py-9 text-center transition-colors sm:min-h-[330px]', dragging ? 'border-primary bg-primary/5' : 'border-[#cbd4e3] bg-[#fafbfe]')}
            onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; setDragging(true) }}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }}
            onDragLeave={(event) => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false) }}
            onDrop={(event) => {
              event.preventDefault()
              dragDepth.current = 0
              setDragging(false)
              void importFiles(Array.from(event.dataTransfer.files))
            }}
          >
            <div className="staff-lines pointer-events-none absolute inset-x-0 top-10 h-24 opacity-60" aria-hidden="true" />
            <div className="relative mb-6 flex size-16 items-center justify-center rounded-2xl border border-border bg-white shadow-[0_5px_14px_-8px_#315cec50]">
              <FileMusic className="size-8 text-primary" strokeWidth={1.4} aria-hidden="true" />
              <span className="absolute -bottom-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full border-[3px] border-white bg-primary text-white"><ArrowUpFromLine className="size-3" aria-hidden="true" /></span>
            </div>
            <h3 className="relative text-lg font-semibold">{dragging ? '松开鼠标，读取乐谱' : '把你的乐谱拖到这里'}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">支持 MusicXML 文件与 MXL 压缩乐谱</p>
            <Button size="lg" className="relative mt-6 h-11 gap-2.5 rounded-lg px-6 shadow-sm" onClick={chooseFile}>
              <Plus aria-hidden="true" />{file ? '更换乐谱文件' : '选择乐谱文件'}
            </Button>
            <input ref={input} type="file" accept=".musicxml,.xml,.mxl" aria-label="乐谱文件" className="hidden" onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? [])
              event.currentTarget.value = ''
              void importFiles(files)
            }} />
            <p className="mt-4 font-mono text-[11px] tracking-wide text-muted-foreground">.musicxml <span className="mx-2 text-border">/</span> .xml <span className="mx-2 text-border">/</span> .mxl</p>
          </div>
          <p className="mt-4 flex items-start justify-center gap-2 text-xs leading-5 text-muted-foreground"><LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />文件仅在此浏览器中处理，不会上传到服务器</p>
        </div>
      </section>

      {status === 'reading' && <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-5" role="status" aria-live="polite"><LoaderCircle className="size-5 shrink-0 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">正在读取文件…</p><p className="mt-1 break-all text-xs text-muted-foreground">{pendingName}</p></div><Button variant="ghost" onClick={cancel}>取消读取</Button></div>}
      {error && <ImportError error={error} onRetry={chooseFile} />}
      {file && <ImportedFile file={file} onRemove={clear} compact={compact} />}
      {status === 'idle' && <div className="flex items-center gap-3 px-1 py-2 text-sm text-muted-foreground"><span className="size-1.5 rounded-full bg-muted-foreground/40" />尚未选择文件<span className="ml-auto text-xs">一次读取一份乐谱</span></div>}
    </div>
  )
}
