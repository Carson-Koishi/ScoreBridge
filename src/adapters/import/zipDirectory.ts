import { ImportFailure } from './errors'

/** Reject hidden duplicate entries and unsupported ZIP envelopes before CRC inflation.
 * Central directory framing is checked independently of JSZip's name-keyed map.
 * ZIP64/multi-volume/self-extracting archives are outside the bounded MXL contract.
 */
export function zipEntryCount(bytes: Uint8Array): number {
  const invalid = () => new ImportFailure('INVALID_MXL','MXL 目录结构无效或使用了不支持的 ZIP 扩展。','请重新导出普通 MXL 文件。')
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let end = bytes.length-22
  for (; end >= Math.max(0,bytes.length-65557); end--) {
    if (view.getUint32(end,true) === 0x06054b50 && end+22+view.getUint16(end+20,true) === bytes.length) break
  }
  if (end < 0 || end < bytes.length-65557) throw invalid()
  const count = view.getUint16(end+10,true), size = view.getUint32(end+12,true), start = view.getUint32(end+16,true)
  if (count === 65535 || view.getUint16(end+4,true) || view.getUint16(end+6,true) || view.getUint16(end+8,true) !== count || start+size !== end) throw invalid()
  let cursor = start, actual = 0
  while (cursor < end) {
    if (cursor+46 > end || view.getUint32(cursor,true) !== 0x02014b50) throw invalid()
    const nameLength = view.getUint16(cursor+28,true), extra = view.getUint16(cursor+30,true), comment = view.getUint16(cursor+32,true)
    const next = cursor+46+nameLength+extra+comment
    if (!nameLength || next > end || view.getUint32(cursor+24,true) === 0xffffffff) throw invalid()
    const attributes = view.getUint32(cursor+38,true)
    const directory = bytes[cursor+46+nameLength-1] === 47 || (attributes & 16) !== 0 || ((attributes >>> 16) & 0xf000) === 0x4000
    if (directory && view.getUint32(cursor+24,true) !== 0) throw invalid()
    actual++; cursor = next
  }
  if (actual !== count) throw invalid()
  return actual
}
