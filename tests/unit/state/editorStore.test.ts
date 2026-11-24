// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createEditorStore } from '@/state/editorStore'
import { n, options, score } from '../../helpers/conversion'

describe('editor history', () => {
  it('selects, edits, undoes and redoes source and derived notes atomically', () => {
    const original = score([[n(),n('D')]])
    const store = createEditorStore(original)
    store.getState().configure(options)
    store.getState().select('P1:m0:e0')
    store.getState().edit({ kind: 'pitch',pitch: { step: 'E',alter: 0,octave: 5 } })
    const edited = store.getState().present
    expect(edited.score).not.toEqual(original)
    expect(store.getState().conversion).toMatchObject({ status: 'ok',value: { measures: [{ events: [{ degree: 3,octaveShift: 1 },{}] }] } })
    store.getState().undo()
    expect(store.getState().present.score).toEqual(original)
    expect(store.getState().present.selectedId).toBe('P1:m0:e0')
    store.getState().redo()
    expect(store.getState().present).toEqual(edited)
  })
  it('tracks tonality in history and clears redo after a branch edit', () => {
    const store = createEditorStore(score([[n()]]))
    store.getState().configure(options)
    store.getState().configure({ ...options,tonality: { source: 'manual',tonic: { step: 'G',alter: 0 },mode: 'major' } })
    expect(store.getState().conversion).toMatchObject({ status: 'ok',value: { measures: [{ events: [{ degree: 4,octaveShift: -1 }] }] } })
    store.getState().undo()
    expect(store.getState().present.options).toEqual(options)
    store.getState().select('P1:m0:e0')
    store.getState().edit({ kind: 'rhythm',type: 'half',dots: 0 })
    expect(store.getState().future).toHaveLength(0)
    store.getState().redo()
    expect(store.getState().past).toHaveLength(1)
  })
  it('does not add failed/no-op edits to history and new sessions start clean', () => {
    const original = score([[n()]])
    const store = createEditorStore(original)
    store.getState().configure(options)
    store.getState().select('P1:m0:e0')
    store.getState().edit({ kind: 'pitch',pitch: { step: 'C',alter: 0,octave: 4 } })
    store.getState().edit({ kind: 'pitch',pitch: { step: 'C',alter: 0,octave: 99 } })
    expect(store.getState().past).toHaveLength(0)
    expect(store.getState().error).not.toBeNull()
    expect(store.getState().present.score).toEqual(original)
    const fresh = createEditorStore(score([[n('D')]]))
    expect(fresh.getState()).toMatchObject({ past: [],future: [],conversion: null,present: { selectedId: null,options: null } })
  })
})
