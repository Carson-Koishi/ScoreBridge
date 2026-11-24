import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import type { ConversionOptions } from '@/core/model/jianpuDocument'

const root = resolve('tests/fixtures/compatibility')
const sources: { id: string; file: string; sha256: string; referencePdf?: string; referenceSha256?: string }[] = ['scorewriter-sources.json', 'suite-sources.json']
  .flatMap(file => JSON.parse(readFileSync(resolve(root, file), 'utf8')))

describe('external compatibility corpus provenance and inspection', () => {
  it('retains every pinned source hash and records actual diagnostic outcomes', async () => {
    expect(sources).toHaveLength(30)
    const observations = []
    for (const source of sources) {
      const bytes = new Uint8Array(readFileSync(resolve(root, source.file)))
      expect(createHash('sha256').update(bytes).digest('hex'), source.id).toBe(source.sha256)
      if (source.referencePdf) expect(createHash('sha256').update(readFileSync(resolve(root,source.referencePdf))).digest('hex'), source.id+' PDF').toBe(source.referenceSha256)
      const imported = await readScoreFile(new File([bytes], source.file.split('/').at(-1)!))
      if (imported.status !== 'ok') { observations.push({ id: source.id, imported }); continue }
      const parsed = parseMusicXml(imported.value.document)
      if (parsed.status !== 'ok') { observations.push({ id: source.id, parsed }); continue }
      const conversions = parsed.value.parts.flatMap(part => part.voiceIds.map(voiceId => {
        const options: ConversionOptions = { selection: { partId: part.id, voiceId }, tonality: { source: 'score' },
          referenceTonicOctave: 4, minorBasis: 'natural-minor', accidentalPolicy: 'measure' }
        return { selection: options.selection, score: convertScore(parsed.value, options),
          // A labelled inspection scenario, not an inferred key or a passing oracle.
          manualC: convertScore(parsed.value, { ...options, tonality: { source: 'manual', tonic: { step: 'C', alter: 0 }, mode: 'major' } }) }
      }))
      observations.push({ id: source.id, parsed, conversions })
    }
    if (process.env.SCOREBRIDGE_COMPAT_INSPECT === '1') {
      mkdirSync('qa-results/phase6', { recursive: true })
      writeFileSync('qa-results/phase6/observations.json', JSON.stringify(observations, null, 2))
    }
    // This test is provenance/diagnostic execution only; independent musical assertions are separate.
    expect(observations).toHaveLength(sources.length)
  })
})
