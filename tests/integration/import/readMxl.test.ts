import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { DEFAULT_IMPORT_LIMITS } from '@/adapters/import/types'
import { containerXml, fixtureFile, fixtureText, zipFile } from '../../helpers/files'

describe('MXL container and bounded extraction', () => {
  it('extracts the provided MXL fixture to the canonical XML', async () => {
    const result = await readScoreFile(fixtureFile('c-major.mxl'))
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.originalXml).toBe(fixtureText())
    expect(result.value.sourcePath).toBe('scores/c-major.musicxml')
    expect(result.value.format).toBe('mxl')
  })

  it('uses container order, not the first XML in the ZIP', async () => {
    const file = await zipFile({
      'decoy.xml': '<html/>',
      'META-INF/container.xml': containerXml(),
      'scores/main.musicxml': fixtureText('g-major.musicxml'),
    })
    const result = await readScoreFile(file)
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.value.originalXml).toBe(fixtureText('g-major.musicxml'))
  })

  it.each([
    [{ 'x.xml': '<score-partwise/>' }, 'MXL_CONTAINER_MISSING'],
    [{ 'META-INF/container.xml': '<container><rootfiles/></container>' }, 'MXL_ROOT_MISSING'],
    [{ 'META-INF/container.xml': containerXml() }, 'MXL_ROOTFILE_MISSING'],
    [{ 'META-INF/container.xml': '<container>' }, 'INVALID_XML'],
  ])('rejects incomplete containers without fallback (%s)', async (entries, code) => {
    expect(await readScoreFile(await zipFile(entries)))
      .toMatchObject({ status: 'error', error: { code } })
  })

  it.each(['../outside.xml', '/absolute.xml', 'https://example.invalid/a.xml', 'C:/a.xml', 'scores\\a.xml', 'scores/../main.xml'])(
    'rejects unsafe root paths: %s', async (path) => {
      expect(await readScoreFile(await zipFile({ 'META-INF/container.xml': containerXml(path) })))
        .toMatchObject({ status: 'error', error: { code: 'UNSAFE_ARCHIVE_PATH' } })
    },
  )

  it('rejects paths that JSZip would silently normalize', async () => {
    const file = await zipFile({ '../main.musicxml': fixtureText(), 'META-INF/container.xml': containerXml('main.musicxml') })
    expect(await readScoreFile(file)).toMatchObject({ status: 'error', error: { code: 'UNSAFE_ARCHIVE_PATH' } })
  })

  it('rejects a non-ZIP file with an MXL suffix', async () => {
    expect(await readScoreFile(new File([fixtureText()], 'bad.mxl')))
      .toMatchObject({ status: 'error', error: { code: 'INVALID_MXL' } })
  })

  it('rejects too many ZIP entries', async () => {
    const file = await zipFile({ 'META-INF/container.xml': containerXml(), 'scores/main.musicxml': fixtureText(), 'extra.txt': 'x' })
    expect(await readScoreFile(file, { limits: { ...DEFAULT_IMPORT_LIMITS, maxEntries: 2 } }))
      .toMatchObject({ status: 'error', error: { code: 'ARCHIVE_LIMIT_EXCEEDED' } })
  })

  it('caps container extraction independently from score extraction', async () => {
    const file = await zipFile({ 'META-INF/container.xml': containerXml() })
    expect(await readScoreFile(file, { limits: { ...DEFAULT_IMPORT_LIMITS, maxContainerBytes: 16 } }))
      .toMatchObject({ status: 'error', error: { code: 'CONTAINER_LIMIT_EXCEEDED' } })
  })

  it('rejects a highly compressed score that exceeds the output limit', async () => {
    const file = await zipFile({
      'META-INF/container.xml': containerXml(),
      'scores/main.musicxml': `<score-partwise><!--${'x'.repeat(512_000)}--></score-partwise>`,
    })
    expect(file.size).toBeLessThan(10_000)
    expect(await readScoreFile(file, { limits: { ...DEFAULT_IMPORT_LIMITS, maxXmlBytes: 32_000 } }))
      .toMatchObject({ status: 'error', error: { code: 'XML_LIMIT_EXCEEDED' } })
  })
})
