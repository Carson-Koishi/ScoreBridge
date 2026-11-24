import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { DEFAULT_IMPORT_LIMITS } from '@/adapters/import/types'
import { fixtureFile, fixtureText } from '../../helpers/files'

describe('local MusicXML file intake (no music conversion)', () => {
  it.each(['c-major.musicxml', 'g-major.musicxml', 'a-minor.musicxml', 'accidentals.musicxml', 'basic-rhythm.musicxml', 'c-major.xml'])(
    'preserves the original XML and file identity: %s', async (name) => {
      const result = await readScoreFile(fixtureFile(name))
      expect(result.status).toBe('ok')
      if (result.status !== 'ok') return
      expect(result.value.fileName).toBe(name)
      expect(result.value.originalXml).toBe(fixtureText(name))
      expect(result.value.document.documentElement.localName).toBe('score-partwise')
      expect(result.value.version).toBe('4.0')
      expect(result.value.sourcePath).toBeNull()
    },
  )

  it('accepts case-insensitive suffixes without relying on browser MIME type', async () => {
    const result = await readScoreFile(new File([fixtureText()], 'SCORE.MUSICXML', { type: '' }))
    expect(result.status).toBe('ok')
  })

  it.each([
    ['musicxml', '<score-partwise/>', 'UNSUPPORTED_EXTENSION'],
    ['score.pdf', 'hello', 'UNSUPPORTED_EXTENSION'],
    ['score.xml', '', 'EMPTY_FILE'],
    ['score.musicxml', '<score-partwise>', 'INVALID_XML'],
    ['score.xml', '<html/>', 'UNSUPPORTED_ROOT'],
    ['score.xml', '<score-timewise/>', 'UNSUPPORTED_ROOT'],
    ['score.xml', '<?xml version="1.0" encoding="ISO-8859-1"?><score-partwise/>', 'UNSUPPORTED_ENCODING'],
  ])('rejects %s with a specific cause (%s)', async (name, text, code) => {
    expect(await readScoreFile(new File([text], name))).toMatchObject({ status: 'error', error: { code } })
  })

  it('rejects invalid UTF-8 bytes instead of replacing them', async () => {
    expect(await readScoreFile(new File([new Uint8Array([0xc3, 0x28])], 'bad.xml')))
      .toMatchObject({ status: 'error', error: { code: 'UNSUPPORTED_ENCODING' } })
  })

  it('rejects oversized raw input before reading its contents', async () => {
    const file = fixtureFile()
    expect(await readScoreFile(file, { limits: { ...DEFAULT_IMPORT_LIMITS, maxInputBytes: 2 } }))
      .toMatchObject({ status: 'error', error: { code: 'INPUT_LIMIT_EXCEEDED' } })
  })

  it('accepts the exact input byte limit', async () => {
    const file = fixtureFile()
    expect((await readScoreFile(file, { limits: { ...DEFAULT_IMPORT_LIMITS, maxInputBytes: file.size } })).status).toBe('ok')
  })

  it('removes an external DOCTYPE while retaining original input', async () => {
    const xml = fixtureText().replace('<score-partwise', '<!DOCTYPE score-partwise SYSTEM "https://example.invalid/score.dtd">\n<score-partwise')
    const result = await readScoreFile(new File([xml], 'score.xml'))
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.originalXml).toBe(xml)
    expect(result.value.checkedXml).not.toContain('DOCTYPE')
    expect(result.value.warnings.length).toBeGreaterThan(0)
  })

  it('rejects internal entities before any XML document is accepted', async () => {
    const xml = '<!DOCTYPE score-partwise [<!ENTITY x SYSTEM "https://example.invalid/secret">]><score-partwise>&x;</score-partwise>'
    expect(await readScoreFile(new File([xml], 'score.xml')))
      .toMatchObject({ status: 'error', error: { code: 'UNSAFE_XML' } })
  })

  it('removes external resource references only from the checked copy', async () => {
    const xml = fixtureText().replace('<part-list>', '<credit><credit-image source="https://example.invalid/a.png"/></credit><link xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="https://example.invalid/x"/><part-list>')
    const result = await readScoreFile(new File([xml], 'score.xml'))
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.originalXml).toContain('example.invalid')
    expect(result.value.checkedXml).not.toContain('example.invalid')
    expect(result.value.warnings.length).toBeGreaterThan(0)
  })

  it('does not apply single-voice or pitch conversion rules at the file-intake stage', async () => {
    const xml = fixtureText().replace('<voice>1</voice>', '<voice>2</voice>')
    expect((await readScoreFile(new File([xml], 'multi.xml'))).status).toBe('ok')
  })

  it('honors cancellation before starting', async () => {
    const controller = new AbortController()
    controller.abort()
    expect(await readScoreFile(fixtureFile(), { signal: controller.signal }))
      .toMatchObject({ status: 'error', error: { code: 'CANCELLED' } })
  })
})
