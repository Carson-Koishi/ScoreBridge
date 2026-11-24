import { createStore } from 'zustand/vanilla'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { asDiagnostic } from '@/adapters/import/errors'
import type { ImportedScore, ImportDiagnostic, ScoreReader } from '@/adapters/import/types'

export interface ImportState {
  status: 'idle' | 'reading' | 'ready' | 'error'
  file: ImportedScore | null
  error: ImportDiagnostic | null
  pendingName: string | null
  importFiles: (files: File[]) => Promise<void>
  clear: () => void
  cancel: () => void
}

export function createImportStore(reader: ScoreReader = readScoreFile) {
  let generation = 0
  let controller: AbortController | null = null
  return createStore<ImportState>((set) => {
    const reset = () => {
      generation += 1
      controller?.abort()
      controller = null
      set({ status: 'idle', file: null, error: null, pendingName: null })
    }
    return {
      status: 'idle', file: null, error: null, pendingName: null,
      clear: reset,
      cancel: reset,
      importFiles: async (files) => {
        if (files.length === 0) return
        reset()
        if (files.length !== 1) {
          set({ status: 'error', error: { code: 'MULTIPLE_FILES', message: '一次只能打开一份乐谱。', hint: '请只选择或拖入一个文件。' } })
          return
        }
        const token = generation
        const current = new AbortController()
        controller = current
        set({ status: 'reading', pendingName: files[0].name })
        try {
          const result = await reader(files[0], { signal: current.signal })
          if (token !== generation) return
          if (result.status === 'ok') set({ status: 'ready', file: result.value, error: null, pendingName: null })
          else if (result.error.code === 'CANCELLED') reset()
          else set({ status: 'error', file: null, error: result.error, pendingName: null })
        } catch (error) {
          if (token === generation) set({ status: 'error', file: null, error: asDiagnostic(error), pendingName: null })
        } finally {
          if (controller === current) controller = null
        }
      },
    }
  })
}

export const importStore = createImportStore()
