import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSZip from 'jszip'

export const fixtureBytes = (name: string) => new Uint8Array(readFileSync(resolve('tests/fixtures/musicxml', name)))
export const fixtureText = (name = 'c-major.musicxml') => readFileSync(resolve('tests/fixtures/musicxml', name), 'utf8')
export const fixtureFile = (name = 'c-major.musicxml') => new File([fixtureBytes(name)], name)

export const containerXml = (path = 'scores/main.musicxml') =>
  `<?xml version="1.0"?><container><rootfiles><rootfile full-path="${path}" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>`

export async function zipFile(entries: Record<string, string | Uint8Array>, name = 'score.mxl') {
  const zip = new JSZip()
  for (const [path, contents] of Object.entries(entries)) zip.file(path, contents, { createFolders: false })
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
  return new File([new Uint8Array(bytes)], name)
}
