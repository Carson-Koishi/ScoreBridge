import { describe, it, expect } from 'vitest'
import { readScorePdf, PDF_INPUT_LIMIT } from '@/adapters/import/readScorePdf'

describe('PDF admission before loading renderer', () => {
  it('rejects empty and oversized documents before reading bytes', async () => {
    const signal = new AbortController().signal
    await expect(readScorePdf(new File([], 'empty.pdf'), signal)).rejects.toThrow('不能为空')
    const large = new File(['%PDF-'], 'large.pdf')
    Object.defineProperty(large, 'size', { value: PDF_INPUT_LIMIT + 1 })
    await expect(readScorePdf(large, signal)).rejects.toThrow('20 MiB')
  })
  it('rejects a renamed image without starting a PDF worker', async () => {
    await expect(readScorePdf(new File(['not a PDF'], 'renamed.pdf'), new AbortController().signal)).rejects.toThrow('不是有效的 PDF')
  })
  it('respects cancellation before reading the file', async () => {
    const controller = new AbortController(); controller.abort()
    await expect(readScorePdf(new File(['%PDF-1.7'], 'score.pdf'), controller.signal)).rejects.toBeDefined()
  })
})
