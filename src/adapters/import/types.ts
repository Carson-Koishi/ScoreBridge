export type ImportCode =
  | 'UNSUPPORTED_EXTENSION' | 'EMPTY_FILE' | 'INPUT_LIMIT_EXCEEDED'
  | 'UNSUPPORTED_ENCODING' | 'INVALID_XML' | 'UNSAFE_XML' | 'UNSUPPORTED_ROOT'
  | 'INVALID_MXL' | 'MXL_CONTAINER_MISSING' | 'MXL_ROOT_MISSING'
  | 'MXL_ROOTFILE_MISSING' | 'UNSAFE_ARCHIVE_PATH' | 'ARCHIVE_LIMIT_EXCEEDED'
  | 'XML_LIMIT_EXCEEDED' | 'CONTAINER_LIMIT_EXCEEDED' | 'READ_FAILED'
  | 'CANCELLED' | 'MULTIPLE_FILES'

export interface ImportDiagnostic {
  code: ImportCode
  message: string
  hint: string
}

export interface ImportLimits {
  maxInputBytes: number
  maxEntries: number
  maxXmlBytes: number
  maxContainerBytes: number
}

export const DEFAULT_IMPORT_LIMITS: Readonly<ImportLimits> = {
  maxInputBytes: 10 * 1024 * 1024,
  maxEntries: 100,
  maxXmlBytes: 20 * 1024 * 1024,
  maxContainerBytes: 64 * 1024,
}

export interface ImportedScore {
  readonly fileName: string
  readonly format: 'musicxml' | 'xml' | 'mxl'
  readonly inputBytes: number
  readonly xmlBytes: number
  readonly sourcePath: string | null
  readonly title: string | null
  readonly version: string | null
  readonly originalBytes: Uint8Array
  readonly originalXml: string
  readonly checkedXml: string
  readonly document: Document
  readonly warnings: readonly string[]
}

export type ImportResult =
  | { status: 'ok'; value: ImportedScore }
  | { status: 'error'; error: ImportDiagnostic }

export interface ImportOptions {
  limits?: ImportLimits
  signal?: AbortSignal
}

export type ScoreReader = (file: File, options?: ImportOptions) => Promise<ImportResult>
