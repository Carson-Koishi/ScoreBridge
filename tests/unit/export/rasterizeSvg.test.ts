import { afterEach,expect,it,vi } from 'vitest'
import { rasterizeSvg } from '@/adapters/export/rasterizeSvg'
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })
function environment(failImage = false) {
  const revoke = vi.fn()
  vi.stubGlobal('URL',{ createObjectURL: vi.fn(() => 'blob:test'),revokeObjectURL: revoke })
  vi.stubGlobal('Image',class {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(value: string) { if (value) queueMicrotask(() => failImage ? this.onerror?.() : this.onload?.()) }
  })
  return revoke
}
it('rejects oversized and pre-cancelled raster work', async () => {
  await expect(rasterizeSvg('',794,1123,10)).rejects.toThrow('尺寸')
  const controller = new AbortController(); controller.abort()
  await expect(rasterizeSvg('',794,1123,2,controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
})
it('cleans up image URLs after image decode failure', async () => {
  const revoke = environment(true)
  await expect(rasterizeSvg('',794,1123,2)).rejects.toThrow('无法生成')
  expect(revoke).toHaveBeenCalledWith('blob:test')
})
it('reports unavailable canvas and failed PNG encoding with URL cleanup', async () => {
  const revoke = environment()
  const getContext = vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null)
  await expect(rasterizeSvg('',794,1123,2)).rejects.toThrow('画布')
  getContext.mockReturnValue({ fillRect: vi.fn(),drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation((callback) => callback(null))
  await expect(rasterizeSvg('',794,1123,2)).rejects.toThrow('PNG 编码失败')
  expect(revoke).toHaveBeenCalledTimes(2)
})
it('cancels a pending PNG encoder without waiting for its callback', async () => {
  const revoke = environment(), controller = new AbortController()
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({ fillRect: vi.fn(),drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(() => { controller.abort() })
  await expect(rasterizeSvg('',794,1123,2,controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  expect(revoke).toHaveBeenCalledOnce()
},1000)
