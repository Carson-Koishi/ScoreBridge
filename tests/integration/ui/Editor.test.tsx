import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EditorWorkspace } from '@/features/editor/EditorWorkspace'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { fixtureFile } from '../../helpers/files'

vi.mock('@/adapters/osmd/createRenderer',() => ({ createRenderer: (host: HTMLElement) => ({ load: async () => {},render: () => { host.innerHTML = '<svg data-osmd-test="true"></svg>' },clear: () => host.replaceChildren() }) }))

describe('editor workspace', () => {
  it('selects a real note, edits pitch/octave/duration, and supports undo/redo and tonality', async () => {
    const imported = await readScoreFile(fixtureFile())
    if (imported.status !== 'ok') throw new Error('fixture import failed')
    const original = imported.value.checkedXml
    render(<EditorWorkspace file={imported.value} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button',{ name: '启用简谱编辑' }))
    const first = () => document.querySelector('[data-event-id="P1:m0:e0"]')!
    expect(first()).toHaveAttribute('data-degree','1')
    await user.click(first())
    await user.selectOptions(screen.getByLabelText('音名'),'E')
    expect(first()).toHaveAttribute('data-degree','3')
    await user.selectOptions(screen.getByLabelText('音符八度'),'5')
    expect(first()).toHaveAttribute('data-octave','1')
    await user.selectOptions(screen.getByLabelText('音符时值'),'half')
    expect(first()).toHaveAttribute('data-duration','2')
    expect(screen.getByText(/第 1 小节超拍/)).toBeVisible()
    await user.click(screen.getByRole('button',{ name: '撤销' }))
    expect(first()).toHaveAttribute('data-duration','1')
    await user.click(screen.getByRole('button',{ name: '重做' }))
    expect(first()).toHaveAttribute('data-duration','2')
    await user.selectOptions(screen.getByLabelText('调性来源'),'manual')
    await user.selectOptions(screen.getByLabelText('主音音名'),'G')
    await user.click(screen.getByRole('button',{ name: '应用调性设置' }))
    expect(first()).toHaveAttribute('data-degree','6')
    expect(imported.value.checkedXml).toBe(original)
    await waitFor(() => expect(screen.getByTestId('original-score').querySelector('svg')).not.toBeNull())
  })
  it('creates a fresh editor session when a file is replaced', async () => {
    const a = await readScoreFile(fixtureFile()), b = await readScoreFile(fixtureFile('g-major.musicxml'))
    if (a.status !== 'ok' || b.status !== 'ok') throw new Error('fixture import failed')
    const view = render(<EditorWorkspace file={a.value} />)
    await userEvent.click(screen.getByRole('button',{ name: '启用简谱编辑' }))
    view.rerender(<EditorWorkspace file={b.value} />)
    expect(screen.queryByTestId('jianpu-score')).not.toBeInTheDocument()
    expect(screen.getByRole('button',{ name: '撤销' })).toBeDisabled()
  })
})
