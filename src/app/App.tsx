import { useEffect, useState } from 'react'
import { RecognitionReview } from '@/features/omr/RecognitionReview'
import { Button } from '@/components/ui/button'
import { useStore } from 'zustand'
import { AudioLines, CircleHelp, ShieldCheck } from 'lucide-react'
import { ImportPanel } from '@/features/import/ImportPanel'
import { ImportGuide } from '@/features/import/ImportGuide'
import { importStore } from '@/state/importStore'
import { EditorWorkspace } from '@/features/editor/EditorWorkspace'

export default function App() {
  const [review, setReview] = useState(false)
  const file = useStore(importStore,(state) => state.file)
  useEffect(() => {
    const preventFileNavigation = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault()
    }
    window.addEventListener('dragover', preventFileNavigation)
    window.addEventListener('drop', preventFileNavigation)
    return () => {
      window.removeEventListener('dragover', preventFileNavigation)
      window.removeEventListener('drop', preventFileNavigation)
    }
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a href="#workspace" className="skip-link">跳到乐谱工作台</a>
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex h-20 max-w-[1560px] items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#workspace" aria-label="ScoreBridge 首页" className="flex items-center gap-3 rounded-sm">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary text-white"><AudioLines className="size-5" strokeWidth={1.7} aria-hidden="true" /></span>
            <span className="font-brand text-[25px] font-semibold tracking-tight">ScoreBridge<span className="text-primary">.</span></span>
          </a>
          <a href={file ? '#workspace' : '#import-guide'} className="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"><CircleHelp className="size-4" aria-hidden="true" /><span className="hidden sm:inline">{file ? '乐谱工作台' : '导入指南'}</span></a>
        </div>
      </header>

      <main id="workspace" tabIndex={-1} className={`mx-auto px-5 pb-16 pt-8 outline-none sm:px-8 ${file ? 'max-w-[1560px]' : 'max-w-[1120px] sm:pt-14'}`}>
        <div className={`flex flex-wrap items-end justify-between gap-5 ${file ? 'mb-5' : 'mb-9 sm:mb-11'}`}>
          <div>
            {!file && <p className="mb-3 flex items-center gap-2.5 text-xs font-medium tracking-[0.12em] text-muted-foreground"><span className="h-px w-6 bg-primary" />你的乐谱工作台</p>}
            <h1 className={`${file ? 'text-2xl' : 'text-[30px] sm:text-[38px]'} font-semibold leading-tight tracking-tight`}>{file ? '对照原谱，编辑简谱' : '从一份乐谱开始'}<span className="text-primary">。</span></h1>
            <p className={`${file ? 'mt-2 text-xs' : 'mt-4 text-sm'} leading-7 text-muted-foreground`}>{file ? '原谱保留在左侧，修改即时呈现在简谱工作副本中。' : '打开 MusicXML，为五线谱与简谱之间搭一座桥。'}</p>
          </div>
          <span className="mb-1 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2 text-[11px] text-muted-foreground"><span className="size-1.5 rounded-full bg-primary" />单旋律编辑预览版</span>
        </div>
        {!file && !review && <Button variant="outline" className="mb-5" onClick={() => setReview(true)}>校对图片识谱结果</Button>}
        {review ? <RecognitionReview onClose={() => setReview(false)} onAccept={next => { setReview(false); void importStore.getState().importFiles([next]) }} /> : <div className={file ? '' : 'grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_270px] lg:gap-10'}>
          <ImportPanel compact={!!file} />
          {!file && <ImportGuide />}
        </div>}
        {file && <EditorWorkspace file={file} />}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-[11px] text-muted-foreground">
          <p className="flex items-center gap-2"><ShieldCheck className="size-3.5" aria-hidden="true" />本地读取 · 无需登录 · 不上传文件</p>
          <p className="font-brand text-sm tracking-wide">A bridge between notations.</p>
        </footer>
      </main>
    </div>
  )
}
