import { asDiagnostic, ImportFailure, throwIfAborted } from './errors'
import { checkScoreXml, decodeUtf8 } from './parseXmlDocument'
import { readFileBytes } from './readFileBytes'
import { readMxl } from './readMxl'
import { DEFAULT_IMPORT_LIMITS, type ImportedScore, type ScoreReader } from './types'

export const readScoreFile: ScoreReader = async (file, options = {}) => {
  const limits = options.limits ?? DEFAULT_IMPORT_LIMITS
  const { signal } = options
  try {
    throwIfAborted(signal)
    const extension = file.name.match(/\.([^.]+)$/)?.[1].toLowerCase()
    if (extension !== 'musicxml' && extension !== 'xml' && extension !== 'mxl') {
      throw new ImportFailure('UNSUPPORTED_EXTENSION', '暂不支持这个文件格式。', '请选择 .musicxml、.xml 或 .mxl 文件；暂不支持 PDF 和图片。')
    }
    if (!file.size) throw new ImportFailure('EMPTY_FILE', '这是一份空文件。', '请检查文件，或从制谱软件重新导出。')
    if (file.size > limits.maxInputBytes) {
      throw new ImportFailure('INPUT_LIMIT_EXCEEDED', '文件超过大小限额。', '当前最多读取 10 MiB，请导出较小的乐谱。')
    }
    const originalBytes = await readFileBytes(file, signal)
    throwIfAborted(signal)
    const extracted = extension === 'mxl'
      ? await readMxl(originalBytes, limits, signal)
      : { xmlBytes: originalBytes, sourcePath: null, warnings: [] as string[] }
    if (extracted.xmlBytes.byteLength > limits.maxXmlBytes) {
      throw new ImportFailure('XML_LIMIT_EXCEEDED', 'XML 内容超过读取限额。', '请导出较小的乐谱后重试。')
    }
    throwIfAborted(signal)
    const originalXml = decodeUtf8(extracted.xmlBytes)
    const checked = checkScoreXml(originalXml)
    const value: ImportedScore = {
      fileName: file.name, format: extension, inputBytes: file.size,
      xmlBytes: extracted.xmlBytes.byteLength, sourcePath: extracted.sourcePath,
      originalBytes, originalXml, ...checked,
      warnings: [...extracted.warnings, ...checked.warnings],
    }
    return { status: 'ok', value }
  } catch (error) {
    return { status: 'error', error: asDiagnostic(error) }
  }
}
