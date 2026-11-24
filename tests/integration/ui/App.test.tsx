import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/app/App'
import { importStore } from '@/state/importStore'
import { fixtureFile } from '../../helpers/files'

vi.mock('@/adapters/osmd/createRenderer',() => ({ createRenderer: (host: HTMLElement) => ({ load: async () => {},render: () => { host.innerHTML = '<svg></svg>' },clear: () => host.replaceChildren() }) }))

beforeEach(() => importStore.getState().clear())

describe('import workspace', () => {
  it('offers an accessible file picker and identifies the current scope honestly', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: '选择乐谱文件' })).toBeVisible()
    expect(screen.getByText(/原始五线谱只读对照/)).toBeVisible()
  })

  it('opens a file, clears it, and allows the same file again', async () => {
    const user = userEvent.setup()
    render(<App />)
    const input = screen.getByLabelText('乐谱文件')
    const file = fixtureFile()
    await user.upload(input, file)
    expect(await screen.findByText('文件已读取')).toBeVisible()
    expect(screen.getByText('c-major.musicxml')).toBeVisible()
    await user.click(screen.getByRole('button', { name: '移除文件' }))
    expect(screen.queryByText('c-major.musicxml')).not.toBeInTheDocument()
    await user.upload(input, file)
    expect(await screen.findByText('文件已读取')).toBeVisible()
  })

  it('shows a recoverable format error and removes the previous file', async () => {
    render(<App />)
    const input = screen.getByLabelText('乐谱文件')
    fireEvent.change(input, { target: { files: [fixtureFile()] } })
    await screen.findByText('文件已读取')
    fireEvent.change(input, { target: { files: [new File(['bad'], 'bad.pdf')] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('暂不支持这个文件格式')
    expect(screen.queryByText('c-major.musicxml')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新选择文件' })).toBeVisible()
  })

  it('accepts a real MXL through the drop zone and reports the selected root path', async () => {
    render(<App />)
    fireEvent.drop(screen.getByRole('region', { name: '拖放乐谱文件' }), { dataTransfer: { types: ['Files'], files: [fixtureFile('c-major.mxl')] } })
    expect(await screen.findByText('文件已读取')).toBeVisible()
    expect(screen.getByText('scores/c-major.musicxml')).toBeVisible()
  })

  it('reports multiple dropped files rather than choosing one', async () => {
    render(<App />)
    fireEvent.drop(screen.getByRole('region', { name: '拖放乐谱文件' }), { dataTransfer: { types: ['Files'], files: [fixtureFile(), fixtureFile('g-major.musicxml')] } })
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('一次只能打开一份乐谱'))
  })
})
