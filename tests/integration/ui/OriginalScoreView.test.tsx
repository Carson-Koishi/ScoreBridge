import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { OriginalScoreView } from '@/adapters/osmd/OriginalScoreView'
import { createRenderer } from '@/adapters/osmd/createRenderer'

vi.mock('@/adapters/osmd/createRenderer',() => ({ createRenderer: vi.fn() }))
const xml = (name: string) => new DOMParser().parseFromString(`<score-partwise id="${name}"/>`,'application/xml')
describe('OSMD lifecycle isolation', () => {
  it('isolates old loads, clones the source, and clears renderers on replacement/unmount', async () => {
    let finishA!: () => void
    const loadA = vi.fn((_document: Document) => new Promise<void>((resolve) => { finishA = resolve }))
    const renderA = vi.fn(), clearA = vi.fn()
    const clearB = vi.fn()
    const loadB = vi.fn(async () => {})
    vi.mocked(createRenderer).mockImplementationOnce(() => ({ load: loadA,render: renderA,clear: clearA }) as unknown as ReturnType<typeof createRenderer>)
    vi.mocked(createRenderer).mockImplementationOnce((host) => ({ load: loadB,render: () => { host.innerHTML = '<svg data-source="B"></svg>' },clear: clearB }) as unknown as ReturnType<typeof createRenderer>)
    const sourceA = xml('A'), sourceB = xml('B')
    const view = render(<OriginalScoreView document={sourceA} />)
    expect(loadA.mock.calls[0]?.[0]).not.toBe(sourceA)
    view.rerender(<OriginalScoreView document={sourceB} />)
    await waitFor(() => expect(screen.getByTestId('original-score').querySelector('[data-source="B"]')).not.toBeNull())
    await act(async () => finishA())
    expect(renderA).not.toHaveBeenCalled()
    expect(clearA).toHaveBeenCalled()
    expect(sourceA.documentElement.getAttribute('id')).toBe('A')
    view.unmount()
    expect(clearB).toHaveBeenCalled()
  })
  it('shows a real load failure without leaving an old score', async () => {
    vi.mocked(createRenderer).mockImplementation(() => ({ load: async () => { throw new Error('Unsupported fixture') },render: vi.fn(),clear: vi.fn() }) as unknown as ReturnType<typeof createRenderer>)
    render(<OriginalScoreView document={xml('bad')} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported fixture')
    expect(screen.getByTestId('original-score').querySelector('svg')).toBeNull()
  })
})
