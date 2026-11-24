import { createStore } from 'zustand/vanilla'
import type { ScoreDocument } from '@/core/model/scoreDocument'
import type { ConversionOptions, ConversionResult } from '@/core/model/jianpuDocument'
import { editEvent, type EditPatch } from '@/core/editing/editEvent'
import { convertScore } from '@/core/conversion/convertScore'
export interface EditorSnapshot { score: ScoreDocument; options: ConversionOptions | null; selectedId: string | null }
export interface EditorState {
  present: EditorSnapshot; past: EditorSnapshot[]; future: EditorSnapshot[]
  conversion: ConversionResult | null; error: string | null
  configure: (options: ConversionOptions) => void; select: (id: string) => void
  edit: (patch: EditPatch) => void; undo: () => void; redo: () => void
}
export function createEditorStore(score: ScoreDocument) {
  const derive = (snapshot: EditorSnapshot) => snapshot.options ? convertScore(snapshot.score,snapshot.options,{ allowIncompleteMeasures: true }) : null
  return createStore<EditorState>((set,get) => {
    const commit = (present: EditorSnapshot) => {
      const state = get()
      set({ present,past: state.present.options ? [...state.past.slice(-99),state.present] : [],future: [],conversion: derive(present),error: null })
    }
    return {
      present: { score,options: null,selectedId: null },past: [],future: [],conversion: null,error: null,
      configure: (options) => {
        const { present } = get()
        if (JSON.stringify(present.options) === JSON.stringify(options)) return
        const sameVoice = present.options?.selection.partId === options.selection.partId && present.options.selection.voiceId === options.selection.voiceId
        commit({ ...present,options,selectedId: sameVoice ? present.selectedId : null })
      },
      select: (id) => {
        const { present } = get()
        const selected = present.options?.selection
        if (selected && present.score.parts.find((p) => p.id === selected.partId)?.measures.some((m) => m.events.some((e) => e.id === id && e.voiceId === selected.voiceId))) {
          set({ present: { ...present,selectedId: id },error: null })
        }
      },
      edit: (patch) => {
        const { present } = get()
        if (!present.options || !present.selectedId) return
        const result = editEvent(present.score,present.options.selection,present.selectedId,patch)
        if (result.status !== 'ok') { set({ error: result.diagnostics.map((d) => d.message).join(' ') }); return }
        if (result.value !== present.score) commit({ ...present,score: result.value })
        else set({ error: null })
      },
      undo: () => {
        const { present,past,future } = get()
        const previous = past.at(-1)
        if (previous) set({ present: previous,past: past.slice(0,-1),future: [present,...future],conversion: derive(previous),error: null })
      },
      redo: () => {
        const { present,past,future } = get()
        const next = future[0]
        if (next) set({ present: next,past: [...past,present],future: future.slice(1),conversion: derive(next),error: null })
      },
    }
  })
}
export type EditorStore = ReturnType<typeof createEditorStore>
