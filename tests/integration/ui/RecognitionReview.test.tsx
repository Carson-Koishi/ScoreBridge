import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { RecognitionReview } from '@/features/omr/RecognitionReview'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import type { ImportResult } from '@/adapters/import/types'

vi.mock('@/adapters/import/readScoreFile', () => ({ readScoreFile: vi.fn() }))
vi.mock('@/adapters/osmd/OriginalScoreView', () => ({ OriginalScoreView: () => null }))

describe('recognition review lifecycle', () => {
  it('aborts the old request and ignores its late failure after replacement', async () => {
    let finish!: (result: ImportResult) => void
    vi.mocked(readScoreFile).mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
      .mockResolvedValueOnce({ status: 'error', error: { code: 'INVALID_XML', message: '新文件错误', hint: '' } })
    render(<RecognitionReview onAccept={vi.fn()} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('识谱结果文件'), { target: { files: [new File(['a'], 'a.xml')] } })
    const signal = vi.mocked(readScoreFile).mock.calls[0][1]!.signal!
    fireEvent.change(screen.getByLabelText('识谱结果文件'), { target: { files: [new File(['b'], 'b.xml')] } })
    expect(signal.aborted).toBe(true)
    expect(await screen.findByRole('alert')).toHaveTextContent('新文件错误')
    await act(async () => finish({ status: 'error', error: { code: 'INVALID_XML', message: '旧文件错误', hint: '' } }))
    expect(screen.getByRole('alert')).toHaveTextContent('新文件错误')
  })
  it('aborts pending reading when unmounted', () => {
    vi.mocked(readScoreFile).mockImplementationOnce(() => new Promise(() => {}))
    const view = render(<RecognitionReview onAccept={vi.fn()} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('识谱结果文件'), { target: { files: [new File(['a'], 'a.xml')] } })
    const signal = vi.mocked(readScoreFile).mock.lastCall![1]!.signal!
    view.unmount()
    expect(signal.aborted).toBe(true)
  })
})
