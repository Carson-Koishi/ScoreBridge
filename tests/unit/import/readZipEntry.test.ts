import { randomBytes } from 'node:crypto'
import JSZip from 'jszip'
import { describe, expect, it, vi } from 'vitest'
import { readZipEntry } from '@/adapters/import/readZipEntry'

describe('bounded ZIP output', () => {
  it('pauses the real stream before retaining the rest of a large entry', async () => {
    const zip = new JSZip().file('data.bin', randomBytes(512_000))
    const loaded = await JSZip.loadAsync(await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }))
    const entry = loaded.file('data.bin')!
    const stream = entry.internalStream('uint8array')
    let observedBytes = 0
    stream.on('data', (chunk) => { observedBytes += chunk.length })
    const pause = vi.spyOn(stream, 'pause')
    vi.spyOn(entry, 'internalStream').mockReturnValue(stream)
    await expect(readZipEntry(entry, 32_000, 'XML_LIMIT_EXCEEDED'))
      .rejects.toMatchObject({ diagnostic: { code: 'XML_LIMIT_EXCEEDED' } })
    expect(pause).toHaveBeenCalledOnce()
    expect(observedBytes).toBeLessThan(512_000)
  })

  it('accepts the exact output limit without changing bytes', async () => {
    const entry = new JSZip().file('x', 'abcd').file('x')!
    expect(Array.from(await readZipEntry(entry, 4, 'XML_LIMIT_EXCEEDED'))).toEqual([97, 98, 99, 100])
  })
})
