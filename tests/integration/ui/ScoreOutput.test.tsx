import { conservativeMeasure } from '@/core/layout/textLayout'
import { fireEvent,render,screen,waitFor } from '@testing-library/react'
import { beforeEach,expect,it,vi } from 'vitest'
import { ScoreOutput } from '@/features/export/ScoreOutput'
import { createExportFile,type ExportArtifact } from '@/adapters/export/exportScore'
import { downloadArtifact } from '@/adapters/export/download'
import { converted,n,score } from '../../helpers/conversion'
vi.mock('@/adapters/export/exportScore',() => ({ createExportFile: vi.fn() }))
vi.mock('@/renderers/svg/measureText',() => ({ withTextMeasure: (run: (m: typeof conservativeMeasure) => unknown) => run(conservativeMeasure) }))
vi.mock('@/adapters/export/download',() => ({ downloadArtifact: vi.fn() }))
const artifact: ExportArtifact = { bytes: new Uint8Array([1]),name: 'test.pdf',mime: 'application/pdf',pageCount: 1 }
const first = converted(score([[n()]])), second = converted(score([[n('E')]]))
const props = { fileName: 'test.xml',selectedId: null,onSelect: vi.fn() }
beforeEach(() => vi.clearAllMocks())
it('never downloads an outdated result after editing or cancellation', async () => {
  let finish!: (value: ExportArtifact) => void
  vi.mocked(createExportFile).mockImplementation(() => new Promise((resolve) => { finish = resolve }))
  const view = render(<ScoreOutput {...props} score={first} />)
  fireEvent.click(screen.getByText('导出 PDF'))
  const signal = vi.mocked(createExportFile).mock.calls[0][3].signal!
  view.rerender(<ScoreOutput {...props} score={second} />)
  expect(signal.aborted).toBe(true)
  finish(artifact)
  await waitFor(() => expect(screen.getByText('导出 PDF')).toBeEnabled())
  expect(downloadArtifact).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('导出 PDF')); fireEvent.click(screen.getByText('取消导出')); finish(artifact)
  await waitFor(() => expect(screen.getByText('导出已取消。')).toBeVisible())
  expect(downloadArtifact).not.toHaveBeenCalled()
})
it('surfaces export failure and permits retry; invalid rhythm cannot start export', async () => {
  vi.mocked(createExportFile).mockRejectedValueOnce(new Error('PNG 编码失败')).mockResolvedValue(artifact)
  const view = render(<ScoreOutput {...props} score={first} />)
  fireEvent.click(screen.getByText('导出 PNG'))
  expect(await screen.findByRole('alert')).toHaveTextContent('PNG 编码失败')
  fireEvent.click(screen.getByText('导出 PNG'))
  await waitFor(() => expect(downloadArtifact).toHaveBeenCalledOnce())
  view.rerender(<ScoreOutput {...props} score={first} blockedReason="请先校正欠拍" />)
  expect(screen.getByText('导出 PNG')).toBeDisabled()
})
