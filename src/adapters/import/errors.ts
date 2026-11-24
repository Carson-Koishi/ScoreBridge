import type { ImportCode, ImportDiagnostic } from './types'

export class ImportFailure extends Error {
  readonly diagnostic: ImportDiagnostic

  constructor(code: ImportCode, message: string, hint: string) {
    super(message)
    this.name = 'ImportFailure'
    this.diagnostic = { code, message, hint }
  }
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw cancelled()
}

export function cancelled() {
  return new ImportFailure('CANCELLED', '已取消读取。', '可以重新选择一份乐谱。')
}

export function asDiagnostic(error: unknown): ImportDiagnostic {
  if (error instanceof ImportFailure) return error.diagnostic
  return { code: 'READ_FAILED', message: '无法读取这份文件。', hint: '请确认文件可访问，或从制谱软件重新导出后再试。' }
}
