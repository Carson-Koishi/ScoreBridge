import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { JianpuScore } from '@/renderers/svg/JianpuScore'
import { converted, n, score } from '../../helpers/conversion'
import { rational as q } from '@/core/model/rational'

it('renders accidentals, distinct octave/augmentation dots, underlines, extensions and ties', () => {
  const input = score([
    [n('C',1,3,{ durationQ: q(3,4),written: { type: 'eighth',dots: 1 } }),n('D',0,5,{ durationQ: q(2),written: { type: 'half',dots: 0 },ties: ['start'] })],
    [n('D',0,5,{ ties: ['stop'] })],
  ])
  const onSelect = vi.fn()
  const view = render(<JianpuScore score={converted(input)} selectedId={null} onSelect={onSelect} />)
  expect(view.container.querySelector('[data-glyph="accidental"]')).toHaveTextContent('♯')
  expect(view.container.querySelectorAll('[data-glyph="octave"]')).toHaveLength(3)
  expect(view.container.querySelectorAll('[data-glyph="augmentation"]')).toHaveLength(1)
  expect(view.container.querySelectorAll('[data-glyph="underline"]')).toHaveLength(1)
  expect(view.container.querySelectorAll('[data-glyph="extension"]')).toHaveLength(1)
  expect(view.container.querySelector('[data-glyph="tie"]')).not.toBeNull()
  fireEvent.keyDown(screen.getAllByRole('button')[0],{ key: 'Enter' })
  expect(onSelect).toHaveBeenCalledWith('P1:m0:e0')
})
