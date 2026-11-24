import type { ScoreDiagnostic, SourceRef } from '../model/scoreDocument'

export class ConversionFailure extends Error {
  readonly diagnostic: ScoreDiagnostic
  constructor(readonly status: 'invalid' | 'unsupported' | 'needs-decision', code: string, message: string, source?: SourceRef) {
    super(message)
    this.diagnostic = { code, severity: 'error', message, ...(source ? { source } : {}) }
  }
}
export function fail(code: string, message: string, source?: SourceRef, status: ConversionFailure['status'] = 'unsupported'): never {
  throw new ConversionFailure(status, code, message, source)
}
