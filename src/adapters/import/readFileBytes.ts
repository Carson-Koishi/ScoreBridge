import { cancelled, ImportFailure, throwIfAborted } from './errors'

export function readFileBytes(file: File, signal?: AbortSignal): Promise<Uint8Array> {
  throwIfAborted(signal)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const abort = () => reader.abort()
    const cleanup = () => {
      signal?.removeEventListener('abort', abort)
      reader.onload = reader.onerror = reader.onabort = null
    }
    reader.onload = () => {
      const result = reader.result
      cleanup()
      if (result instanceof ArrayBuffer) resolve(new Uint8Array(result))
      else reject(new ImportFailure('READ_FAILED', '未能读取文件内容。', '请重新选择文件。'))
    }
    reader.onerror = () => {
      cleanup()
      reject(new ImportFailure('READ_FAILED', '文件读取失败。', '请检查文件是否已移动，或重新选择文件。'))
    }
    reader.onabort = () => { cleanup(); reject(cancelled()) }
    signal?.addEventListener('abort', abort, { once: true })
    try { reader.readAsArrayBuffer(file) } catch (error) { cleanup(); reject(error) }
  })
}
