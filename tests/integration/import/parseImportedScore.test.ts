import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { fixtureFile } from '../../helpers/files'

describe('file intake to independent MusicXML Parser', () => {
  it('produces the same ScoreDocument from XML and MXL packaging', async () => {
    const parsed = []
    for (const name of ['c-major.musicxml', 'c-major.xml', 'c-major.mxl']) {
      const imported = await readScoreFile(fixtureFile(name))
      expect(imported.status).toBe('ok')
      if (imported.status !== 'ok') throw new Error('fixture import failed')
      const result = parseMusicXml(imported.value.document)
      expect(result.status).toBe('ok')
      if (result.status !== 'ok') throw new Error('fixture parse failed')
      expect(result.value.parts[0].measures[0].events[0]).toMatchObject({
        kind: 'note', pitch: { step: 'C', alter: 0, octave: 4 },
        onsetQ: { numerator: 0, denominator: 1 }, durationQ: { numerator: 1, denominator: 1 },
      })
      parsed.push(result.value)
    }
    expect(parsed[1]).toEqual(parsed[0])
    expect(parsed[2]).toEqual(parsed[0])
  })
})
