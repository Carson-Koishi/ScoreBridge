// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { PDFDocument,PDFImage } from 'pdf-lib'
import JSZip from 'jszip'
import { createExportFile } from '@/adapters/export/exportScore'
import { paginateScore } from '@/core/layout/paginateScore'
import { converted,n,score } from '../../helpers/conversion'

// Independent valid 1x1 PNG; browser tests verify full-resolution rasterization separately.
const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==','base64'))
const document = (bars = 1) => paginateScore(converted(score(Array.from({ length: bars },() => [n(),n('D'),n('E'),n('F')]))))
describe('local export assembly', () => {
  it('finishes embedding each image before rasterizing another page to release decoded buffers', async () => {
    const embed = vi.spyOn(PDFImage.prototype,'embed') // call-through: real embedding, no replacement
    let rasterized = 0
    const result = await createExportFile(document(32),'pdf','memory',{ scale: 2 },async () => {
      if (rasterized > 0) expect(embed.mock.calls.length).toBeGreaterThanOrEqual(rasterized)
      rasterized++; return png
    })
    expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(rasterized)
  })
  it('creates an actual readable A4 PDF with one image per page and title metadata', async () => {
    const doc = document(32), rasterize = vi.fn(async () => png)
    const result = await createExportFile(doc,'pdf','中文乐谱',{ scale: 2 },rasterize)
    expect(result.name).toBe('中文乐谱-jianpu.pdf')
    expect(result.mime).toBe('application/pdf')
    const pdf = await PDFDocument.load(result.bytes)
    expect(pdf.getPageCount()).toBe(doc.pages.length)
    expect(pdf.getTitle()).toBe(doc.title)
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1)
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(841.89,1)
    expect(rasterize).toHaveBeenCalledTimes(doc.pages.length)
  })
  it('returns a single PNG or an ordered multi-page ZIP without silently dropping pages', async () => {
    const single = await createExportFile(document(),'png','score',{ scale: 3 },async () => png)
    expect(single.name).toBe('score-jianpu.png')
    expect(single.bytes).toEqual(png)
    const doc = document(32)
    const multi = await createExportFile(doc,'png','score',{ scale: 2 },async () => png)
    const zip = await JSZip.loadAsync(multi.bytes)
    const names = Object.keys(zip.files)
    expect(names).toHaveLength(doc.pages.length)
    expect(names[0]).toBe('score-page-001.png')
    expect(await zip.file(names.at(-1)!)!.async('uint8array')).toEqual(png)
  })
  it('escapes title text and emits self-contained SVG without selection UI or external resources', async () => {
    const doc = { ...document(),title: '<script>alert("x")</script> 中文' }
    const rasterize = vi.fn(async (_svg: string) => png)
    await createExportFile(doc,'png','../unsafe/name.xml',{ scale: 2 },rasterize)
    const svg = rasterize.mock.calls[0][0]
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(svg).toContain('&lt;script&gt;')
    expect(svg).not.toMatch(/<script|foreignObject|class="note-hitbox"|href=/)
  })
  it('stops on cancellation and reports raster errors without an artifact', async () => {
    const controller = new AbortController()
    const rasterize = vi.fn(async () => { controller.abort(); return png })
    await expect(createExportFile(document(32),'pdf','score',{ scale: 2,signal: controller.signal },rasterize)).rejects.toMatchObject({ name: 'AbortError' })
    expect(rasterize).toHaveBeenCalledTimes(1)
    await expect(createExportFile(document(),'png','score',{ scale: 2 },async () => { throw new Error('图像生成失败') })).rejects.toThrow('图像生成失败')
  })
  it('rejects invalid scale, empty output and excessive page counts', async () => {
    await expect(createExportFile({ ...document(),pages: [] },'png','score',{ scale: 2 },async () => png)).rejects.toThrow()
    await expect(createExportFile(document(),'png','score',{ scale: 9 as 2 },async () => png)).rejects.toThrow()
    await expect(createExportFile(document(),'png','score',{ scale: 1 as 2 },async () => png)).rejects.toThrow('分辨率')
    const doc = document()
    await expect(createExportFile({ ...doc,pages: Array(101).fill(doc.pages[0]) },'pdf','score',{ scale: 2 },async () => png)).rejects.toThrow()
  })
})
