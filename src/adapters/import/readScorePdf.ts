import { readFileBytes } from './readFileBytes'

export const PDF_INPUT_LIMIT = 20 * 1024 * 1024
export const PDF_PAGE_LIMIT = 50
export interface ScorePdf {
  pages: number
  render: (page: number, signal: AbortSignal) => Promise<File>
  close: () => Promise<void>
}

export async function readScorePdf(file: File, signal: AbortSignal): Promise<ScorePdf> {
  if (!file.size || file.size > PDF_INPUT_LIMIT) throw new Error('PDF 不能为空，且不能超过 20 MiB。')
  const bytes = await readFileBytes(file, signal)
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Error('文件不是有效的 PDF。')
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  signal.throwIfAborted()
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: bytes, stopAtErrors: true })
  let closed = false
  const close = async () => {
    if (closed) return
    closed = true
    signal.removeEventListener('abort', abort)
    await task.destroy()
  }
  const abort = () => { void close().catch(() => {}) }
  signal.addEventListener('abort', abort, { once: true })
  try {
    const document = await task.promise
    signal.throwIfAborted()
    if (document.numPages > PDF_PAGE_LIMIT) throw new Error(`PDF 超过 ${PDF_PAGE_LIMIT} 页，请拆分后导入。`)
    return {
      pages: document.numPages,
      close,
      render: async (pageNumber, pageSignal) => {
        pageSignal.throwIfAborted()
        if (closed) throw new Error('PDF 已关闭，请重新选择。')
        if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > document.numPages) throw new Error('请选择有效的 PDF 页码。')
        const page = await document.getPage(pageNumber)
        const canvas = window.document.createElement('canvas')
        try {
          pageSignal.throwIfAborted()
          const unit = page.getViewport({ scale: 1 })
          if (!Number.isFinite(unit.width * unit.height) || unit.width <= 0 || unit.height <= 0) throw new Error('PDF 页面尺寸无效。')
          const scale = Math.min(300 / 72, Math.sqrt(12_000_000 / (unit.width * unit.height)), 8192 / Math.max(unit.width, unit.height))
          const viewport = page.getViewport({ scale })
          canvas.width = Math.max(1, Math.floor(viewport.width)); canvas.height = Math.max(1, Math.floor(viewport.height))
          const rendering = page.render({ canvas, viewport })
          const cancel = () => rendering.cancel()
          pageSignal.addEventListener('abort', cancel, { once: true })
          try { await rendering.promise } finally { pageSignal.removeEventListener('abort', cancel) }
          pageSignal.throwIfAborted()
          const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('无法生成 PDF 页面图片。')), 'image/png'))
          pageSignal.throwIfAborted()
          if (blob.size > 10 * 1024 * 1024) throw new Error('生成的页面图片超过 10 MiB，请先缩小 PDF 页面。')
          return new File([blob], `${file.name.replace(/\.pdf$/i, '')}-第${pageNumber}页.png`, { type: 'image/png' })
        } finally {
          canvas.width = 0; canvas.height = 0; page.cleanup()
        }
      },
    }
  } catch (error) {
    await close().catch(() => {})
    if (signal.aborted) throw new DOMException('已取消', 'AbortError')
    if (error instanceof Error && error.name === 'PasswordException') throw new Error('此 PDF 需要密码，请先解锁后再导入。')
    throw error
  }
}
