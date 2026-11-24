import { awaitExport } from './awaitExport'
/** Browser-only rasterization; URLs and backing canvas memory are always released. */
export async function rasterizeSvg(svg: string,width: number,height: number,scale: number,signal?: AbortSignal): Promise<Uint8Array> {
  signal?.throwIfAborted()
  if (!Number.isFinite(width*height*scale*scale) || width <= 0 || height <= 0 || scale < 1 || width*height*scale*scale > 16_000_000) throw new Error('导出图像尺寸超过浏览器限额。')
  await awaitExport(document.fonts?.ready,signal)
  signal?.throwIfAborted()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width*scale); canvas.height = Math.round(height*scale)
  const url = URL.createObjectURL(new Blob([svg],{ type: 'image/svg+xml;charset=utf-8' }))
  const image = new Image()
  try {
    await new Promise<void>((resolve,reject) => {
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort',abort); image.onload = null; image.onerror = null }
      const abort = () => { cleanup(); reject(new DOMException('导出已取消。','AbortError')) }
      const timer = setTimeout(() => { cleanup(); reject(new Error('乐谱图像生成超时，请重试。')) },20_000)
      image.onload = () => { cleanup(); resolve() }
      image.onerror = () => { cleanup(); reject(new Error('无法生成乐谱图像，请重试。')) }
      signal?.addEventListener('abort',abort,{ once: true })
      image.src = url
    })
    signal?.throwIfAborted()
    const context = canvas.getContext('2d')
    if (!context) throw new Error('当前浏览器无法创建图像画布。')
    context.fillStyle = '#ffffff'; context.fillRect(0,0,canvas.width,canvas.height)
    context.drawImage(image,0,0,canvas.width,canvas.height)
    const blob = await awaitExport(new Promise<Blob>((resolve,reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG 编码失败，请降低分辨率后重试。')),'image/png')),signal)
    signal?.throwIfAborted()
    return new Uint8Array(await blob.arrayBuffer())
  } finally {
    image.onload = null; image.onerror = null; image.src = ''
    URL.revokeObjectURL(url)
    canvas.width = 0; canvas.height = 0
  }
}
