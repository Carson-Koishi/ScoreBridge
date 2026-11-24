import JSZip from 'jszip'
import { ImportFailure, throwIfAborted } from './errors'
import { decodeUtf8, parseXmlDocument } from './parseXmlDocument'
import { readZipEntry } from './readZipEntry'
import { zipEntryCount } from './zipDirectory'
import type { ImportLimits } from './types'

function assertArchivePath(path: string) {
  const parts = path.replace(/\/$/, '').split('/')
  if (!path || path.startsWith('/') || /[\\:\u0000-\u001f]/.test(path)
      || parts.some((part) => !part || part === '..' || part === '.')) {
    throw new ImportFailure('UNSAFE_ARCHIVE_PATH', 'MXL 包含无效的内部文件路径。', '请从制谱软件重新导出 MXL 文件。')
  }
}

export async function readMxl(bytes: Uint8Array, limits: ImportLimits, signal?: AbortSignal) {
  throwIfAborted(signal)
  let zip: JSZip
  try {
    // checkCRC32 would inflate every archive entry before our output limits run.
    zip = await JSZip.loadAsync(bytes, { checkCRC32: false, createFolders: false })
  } catch {
    throw new ImportFailure('INVALID_MXL', '这份 MXL 不是可读取的 ZIP 压缩包。', '请重新导出 MXL；不要只修改普通文件的扩展名。')
  }
  throwIfAborted(signal)
  const entries = Object.values(zip.files)
  if (zipEntryCount(bytes) !== entries.length) throw new ImportFailure('INVALID_MXL','MXL 存在重名或冲突的文件入口。','请重新导出 MXL。')
  if (entries.length > limits.maxEntries) {
    throw new ImportFailure('ARCHIVE_LIMIT_EXCEEDED', 'MXL 内的文件数量超过限额。', '请导出只包含当前乐谱的压缩文件。')
  }
  for (const entry of entries) {
    assertArchivePath(entry.name)
    if (entry.unsafeOriginalName) assertArchivePath(entry.unsafeOriginalName)
  }
  const container = zip.file('META-INF/container.xml')
  if (!container) throw new ImportFailure('MXL_CONTAINER_MISSING', 'MXL 缺少 META-INF/container.xml。', '这是不完整的 MusicXML 压缩包，请重新导出。')
  const containerBytes = await readZipEntry(container, limits.maxContainerBytes, 'CONTAINER_LIMIT_EXCEEDED', signal)
  const { document, warnings } = parseXmlDocument(decodeUtf8(containerBytes))
  const root = document.documentElement
  const rootfiles = Array.from(root.children).find((node) => node.localName === 'rootfiles')
  const rootfile = rootfiles && Array.from(rootfiles.children).find((node) => node.localName === 'rootfile')
  const sourcePath = rootfile?.getAttribute('full-path')
  if (root.localName !== 'container' || !sourcePath) {
    throw new ImportFailure('MXL_ROOT_MISSING', 'MXL 没有声明主乐谱文件。', '请重新导出包含有效 rootfile 入口的 MXL。')
  }
  assertArchivePath(sourcePath)
  const entry = zip.file(sourcePath)
  if (!entry) throw new ImportFailure('MXL_ROOTFILE_MISSING', 'MXL 指向的主乐谱文件不存在。', '压缩包可能不完整，请重新导出或下载。')
  const xmlBytes = await readZipEntry(entry, limits.maxXmlBytes, 'XML_LIMIT_EXCEEDED', signal)
  // Bound every retained/public entry before JSZip's supported CRC option inflates
  // the archive again. Never enable unbounded checkCRC32 on untrusted input.
  let remaining = limits.maxXmlBytes + limits.maxContainerBytes - xmlBytes.length - containerBytes.length
  for (const extra of entries) {
    if (extra.dir || extra === entry || extra === container) continue
    const content = await readZipEntry(extra,remaining,'ARCHIVE_LIMIT_EXCEEDED',signal)
    remaining -= content.length
  }
  throwIfAborted(signal)
  try { await JSZip.loadAsync(bytes,{ checkCRC32: true,createFolders: false }) }
  catch { throw new ImportFailure('INVALID_MXL','MXL 完整性校验失败（CRC32），压缩内容可能已损坏。','请重新下载或从制谱软件重新导出文件。') }
  throwIfAborted(signal)
  return { xmlBytes, sourcePath, warnings }
}
