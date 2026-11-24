import { expect,it } from 'vitest'
import JSZip from 'jszip'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { containerXml,fixtureText } from '../../helpers/files'
import { DEFAULT_IMPORT_LIMITS } from '@/adapters/import/types'
import { zipFile } from '../../helpers/files'

it.each(['score.xml','extra.txt'])('rejects real CRC corruption in %s without a partial result', async (target) => {
  const zip = new JSZip()
  zip.file('META-INF/container.xml',containerXml('score.xml'),{ createFolders: false })
  zip.file('score.xml',fixtureText()); zip.file('extra.txt','unique auxiliary payload')
  const bytes = await zip.generateAsync({ type: 'uint8array',compression: 'STORE' })
  expect((await readScoreFile(new File([new Uint8Array(bytes)],'good.mxl'))).status).toBe('ok')
  const needle = new TextEncoder().encode(target === 'score.xml' ? '<step>C</step>' : 'unique auxiliary payload')
  const index = bytes.findIndex((_,i) => needle.every((b,j) => bytes[i+j] === b))
  expect(index).toBeGreaterThan(0)
  bytes[index+(target === 'score.xml' ? 6 : 0)] ^= 7
  await expect(JSZip.loadAsync(bytes,{ checkCRC32: true })).rejects.toThrow(/CRC32/)
  const result = await readScoreFile(new File([new Uint8Array(bytes)],'damaged.mxl'))
  expect(result).toMatchObject({ status: 'error',error: { code: 'INVALID_MXL' } })
  expect(result).not.toHaveProperty('value')
})

it('bounds auxiliary decompression before CRC, including highly compressed unused files', async () => {
  const file = await zipFile({ 'META-INF/container.xml': containerXml('score.xml'),'score.xml': fixtureText(),'extra.bin': 'x'.repeat(100_000) })
  expect(await readScoreFile(file,{ limits: { ...DEFAULT_IMPORT_LIMITS,maxXmlBytes: 4000,maxContainerBytes: 1000 } })).toMatchObject({ status: 'error',error: { code: 'ARCHIVE_LIMIT_EXCEEDED' } })
})
it('rejects duplicate entries hidden by a name-keyed ZIP map', async () => {
  const zip = new JSZip(); zip.file('META-INF/container.xml',containerXml('score.xml'),{ createFolders: false }); zip.file('score.xml',fixtureText()); zip.file('extra.txt','x')
  const bytes = await zip.generateAsync({ type: 'uint8array',compression: 'STORE' })
  const from = new TextEncoder().encode('extra.txt'), to = new TextEncoder().encode('score.xml')
  for (let i=0;i<bytes.length;i++) if (from.every((b,j) => bytes[i+j] === b)) bytes.set(to,i)
  expect(await readScoreFile(new File([new Uint8Array(bytes)],'duplicate.mxl'))).toMatchObject({ status: 'error',error: { code: 'INVALID_MXL' } })
})
