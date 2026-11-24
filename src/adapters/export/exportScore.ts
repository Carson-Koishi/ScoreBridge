import type { PagedScore } from '@/core/layout/paginateScore'
import { PAPER } from '@/core/layout/paginateScore'
import { PDFDocument, PageSizes } from 'pdf-lib'
import JSZip from 'jszip'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PrintablePage } from '@/renderers/svg/PrintablePage'
import { rasterizeSvg } from './rasterizeSvg'
export interface ExportArtifact { bytes: Uint8Array; name: string; mime: string; pageCount: number }
export interface ExportOptions { scale: 2 | 3; signal?: AbortSignal; onProgress?: (page: number,total: number) => void }
export type Rasterizer = (svg: string,width: number,height: number,scale: number,signal?: AbortSignal) => Promise<Uint8Array>
export function safeBaseName(name: string): string {
  const cleaned = name.replace(/\.(musicxml|xml|mxl)$/i,'').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'_').replace(/^\.+|[. ]+$/g,'').trim()
  return Array.from(cleaned || 'ScoreBridge').slice(0,80).join('')
}
export async function createExportFile(document: PagedScore,format: 'pdf' | 'png',baseName: string,options: ExportOptions,rasterizer: Rasterizer = rasterizeSvg): Promise<ExportArtifact> {
  const { signal } = options
  signal?.throwIfAborted()
  if (![2,3].includes(options.scale)) throw new Error('请选择 2× 或 3× 导出分辨率。')
  if (!document.pages.length || document.pages.length > PAPER.maxPages) throw new Error('导出页数无效或超过 100 页。')
  const name = safeBaseName(baseName)
  const pdf = format === 'pdf' ? await PDFDocument.create() : null
  pdf?.setTitle(document.title); pdf?.setCreator('ScoreBridge'); pdf?.setProducer('ScoreBridge / pdf-lib')
  const zip = new JSZip()
  let single: Uint8Array = new Uint8Array(), retained = 0
  const maxBytes = 128*1024*1024
  for (const page of document.pages) {
    signal?.throwIfAborted()
    options.onProgress?.(page.number,document.pages.length)
    const svg = renderToStaticMarkup(createElement(PrintablePage,{ document,page }))
    const png = await rasterizer(svg,page.width,page.height,options.scale,signal)
    signal?.throwIfAborted()
    if (!png.length) throw new Error(`第 ${page.number} 页生成了空图像。`)
    retained += png.byteLength
    if (retained > maxBytes) throw new Error('导出内容超过 128 MiB，请降低分辨率或拆分乐谱。')
    if (pdf) {
      const image = await pdf.embedPng(png)
      const outputPage = pdf.addPage(PageSizes.A4)
      outputPage.drawImage(image,{ x: 0,y: 0,width: outputPage.getWidth(),height: outputPage.getHeight() })
      // pdf-lib drops decoded RGB/alpha buffers after embed(); do not retain
      // every full-resolution page until pdf.save() on a long score.
      await image.embed()
    } else if (document.pages.length === 1) single = png
    else zip.file(`${name}-page-${String(page.number).padStart(3,'0')}.png`,png)
    await new Promise<void>((resolve) => setTimeout(resolve,0))
  }
  signal?.throwIfAborted()
  const bytes = pdf ? await pdf.save() : document.pages.length === 1 ? single : await zip.generateAsync({ type: 'uint8array',compression: 'STORE' })
  signal?.throwIfAborted()
  if (bytes.byteLength > maxBytes) throw new Error('导出文件超过 128 MiB，请拆分乐谱。')
  return { bytes,name: `${name}-jianpu.${pdf ? 'pdf' : document.pages.length === 1 ? 'png' : 'zip'}`,mime: pdf ? 'application/pdf' : document.pages.length === 1 ? 'image/png' : 'application/zip',pageCount: document.pages.length }
}
