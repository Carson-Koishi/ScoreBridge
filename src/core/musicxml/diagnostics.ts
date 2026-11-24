import type { ScoreDiagnostic, SourceRef } from '../model/scoreDocument'

export class ParseFailure extends Error {
  readonly diagnostic: ScoreDiagnostic
  constructor(readonly status: 'invalid' | 'unsupported', code: string, message: string, source?: SourceRef) {
    super(message)
    this.diagnostic = { code, severity: 'error', message, ...(source ? { source } : {}) }
  }
}
export function fail(code: string, message: string, source?: SourceRef, status: 'invalid' | 'unsupported' = 'invalid'): never {
  throw new ParseFailure(status, code, message, source)
}

export interface ParseContext {
  diagnostics: ScoreDiagnostic[]
  ignored: Set<string>
  eventCount: number
  maxEvents: number
}

export function reportIgnored(context: ParseContext, tag: string, source: SourceRef) {
  if (context.ignored.has(tag)) return
  context.ignored.add(tag)
  context.diagnostics.push({ code: 'IGNORED_NOTATION', severity: 'warning', message: `当前模型未保留 ${tag} 的演奏或排印信息；事件仍按原谱书写顺序保留。`, source })
}
