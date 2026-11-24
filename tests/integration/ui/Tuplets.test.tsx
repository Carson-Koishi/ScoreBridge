import { expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { parsed } from '../../helpers/scoreXml'
import { tupletXml } from '../../helpers/tuplets'
import { converted, options } from '../../helpers/conversion'
import { layoutScore } from '@/core/layout/layoutScore'
import { paginateScore } from '@/core/layout/paginateScore'
import { ScoreGraphics } from '@/renderers/svg/ScoreGraphics'
import { NoteInspector } from '@/features/editor/NoteInspector'
import { createEditorStore } from '@/state/editorStore'

it('renders a bracket and number above triplets without hiding octave dots', () => {
  const doc = converted(parsed(tupletXml()))
  const scene = layoutScore(doc, 600)
  const view = render(<svg><ScoreGraphics scene={scene} /></svg>)
  expect(view.container.querySelector('[data-glyph="tuplet-number"]')).toHaveTextContent('3')
  expect(view.container.querySelector('[data-glyph="tuplet-bracket"]')).not.toBeNull()
  expect(view.container.querySelectorAll('[data-glyph="octave"]')).toHaveLength(3)
  expect(scene.tuplets?.[0].y).toBeGreaterThan(scene.measures[0].y + 40)
  expect(scene.tuplets?.[0].y).toBeLessThan(scene.measures[0].events[0].y - 45)
})
it('preserves all group members across print fragments and pages, with bounded brackets', () => {
  const doc = converted(parsed(tupletXml(6,4,'eighth',4,12)))
  const pages = paginateScore(doc).pages
  expect(pages.length).toBeGreaterThan(1)
  const segments = pages.flatMap(p => p.tuplets ?? [])
  expect(new Set(segments.map(s => s.id)).size).toBe(12)
  expect(segments.some(s => s.continued)).toBe(true)
  expect(segments.some(s => s.continuation)).toBe(true)
  expect(segments.flatMap(s => s.eventIds)).toHaveLength(72)
  expect(new Set(segments.flatMap(s => s.eventIds)).size).toBe(72)
  for (const page of pages) for (const segment of page.tuplets ?? []) {
    expect(segment.x1).toBeGreaterThanOrEqual(36)
    expect(segment.x2).toBeLessThanOrEqual(758)
    expect(segment.y).toBeGreaterThan(page.musicTop + 40)
    expect(segment.y).toBeLessThan(1063)
  }
})
it('explains and disables rhythm editing for a tuplet while allowing pitch selection', () => {
  const store = createEditorStore(parsed(tupletXml()))
  store.getState().configure(options); store.getState().select('P1:m0:e0')
  render(<NoteInspector store={store} />)
  expect(screen.getByLabelText('音符时值')).toBeDisabled()
  expect(screen.getByLabelText('附点')).toBeDisabled()
  expect(screen.getByLabelText('音名')).toBeEnabled()
  expect(screen.getByText(/含连音组/)).toBeVisible()
})
