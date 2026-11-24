// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { n, notes, score } from '../../helpers/conversion'

describe('accidental display policies', () => {
  it('suppresses repetitions, cancels to natural, and resets at barlines', () => {
    const result = notes(score([[n('F',1),n('F',1),n('F'),n('F')],[n('F',1),n('F'),n('F',-1),n('F')],[n('F')]]))
    expect(result.map((e) => e.displayAccidental)).toEqual(['sharp',null,'natural',null,'sharp','natural','flat','natural',null])
    expect(result.map((e) => e.alteration)).toEqual([1,1,0,0,1,0,-1,0,0])
  })
  it('scopes state by degree AND octave and supports double accidentals', () => {
    expect(notes(score([[n('C',1),n('D'),n('C',1,5),n('C',2),n('C',-2),n('C')]])).map((e) => e.displayAccidental))
      .toEqual(['sharp',null,'sharp','double-sharp','double-flat','natural'])
  })
  it('explicit mode marks every alteration without carry', () => {
    expect(notes(score([[n('C',1),n('C',1),n('C')]]), { accidentalPolicy: 'explicit' }).map((e) => e.displayAccidental)).toEqual(['sharp','sharp',null])
  })
  it('recomputes target signs instead of copying source accidental glyphs', () => {
    const input = score([[n('F',0,5,{ accidental: 'natural' }),n('F',1,5,{ accidental: 'sharp' })]])
    expect(notes(input, { tonality: { source: 'manual', tonic: { step: 'G', alter: 0 }, mode: 'major' } }).map((e) => [e.alteration, e.displayAccidental]))
      .toEqual([[-1,'flat'],[0,'natural']])
  })
})
