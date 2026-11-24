import type { JSZipObject } from 'jszip'
import { cancelled, ImportFailure, throwIfAborted } from './errors'
import type { ImportCode } from './types'

/** Bound retained output while reading; never accumulate the complete entry before checking. */
export function readZipEntry(entry: JSZipObject, maxBytes: number, code: ImportCode, signal?: AbortSignal): Promise<Uint8Array> {
  throwIfAborted(signal)
  return new Promise((resolve, reject) => {
    const stream = entry.internalStream('uint8array')
    let chunks: Uint8Array[] = []
    let length = 0
    let settled = false
    const cleanup = () => { signal?.removeEventListener('abort', abort) }
    const fail = (error: unknown) => {
      if (settled) return
      settled = true
      stream.pause()
      chunks = []
      cleanup()
      reject(error)
    }
    const abort = () => fail(cancelled())
    stream.on('data', (chunk: Uint8Array) => {
      // An inflater may finish its current compressed block after pause().
      // Discard those callbacks; never retain output beyond the configured cap.
      if (settled) return
      length += chunk.byteLength
      if (length > maxBytes) {
        fail(new ImportFailure(code, '压缩包中的 XML 内容超过读取限额。', '请导出较小的单份乐谱后重试。'))
        return
      }
      chunks.push(chunk)
    })
    stream.on('error', () => fail(new ImportFailure('INVALID_MXL', '压缩内容已损坏，无法解压。', '请重新下载或从制谱软件导出 MXL。')))
    stream.on('end', () => {
      if (settled) return
      settled = true
      cleanup()
      const output = new Uint8Array(length)
      let offset = 0
      for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
      chunks = []
      resolve(output)
    })
    signal?.addEventListener('abort', abort, { once: true })
    stream.resume()
  })
}
