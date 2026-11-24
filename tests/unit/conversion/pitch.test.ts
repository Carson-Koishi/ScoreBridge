// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { attrs, n, notes, options, score } from '../../helpers/conversion'
import { convertScore } from '@/core/conversion/convertScore'
import type { KeySignature, NoteEvent } from '@/core/model/scoreDocument'

describe('tonic-relative pitch conversion', () => {
  it.each([
    [0, 'major', ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], [4,4,4,4,4,4,4,5], [0,0,0,0,0,0,0,0]],
    [1, 'major', ['G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], [4,4,4,5,5,5,5,5], [0,0,0,0,0,0,1,0]],
    [0, 'minor', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'A'], [4,4,5,5,5,5,5,5], [0,0,0,0,0,0,0,0]],
  ])('converts scale fifths=%s mode=%s without applying the key twice', (fifths, mode, steps, octaves, alters) => {
    const events = steps.map((s, i) => n(s as NoteEvent['pitch']['step'], alters[i], octaves[i], { attributes: { ...attrs, keys: { '*': { fifths, mode } } } }))
    const result = notes(score([events]))
    expect(result.map((e) => e.degree)).toEqual([1,2,3,4,5,6,7,1])
    expect(result.map((e) => e.alteration)).toEqual([0,0,0,0,0,0,0,0])
    expect(result.map((e) => e.octaveShift)).toEqual([0,0,0,0,0,0,0,1])
  })

  it.each([
    [-7,'C',-1,'A',-1], [-6,'G',-1,'E',-1], [-5,'D',-1,'B',-1], [-4,'A',-1,'F',0],
    [-3,'E',-1,'C',0], [-2,'B',-1,'G',0], [-1,'F',0,'D',0], [0,'C',0,'A',0],
    [1,'G',0,'E',0], [2,'D',0,'B',0], [3,'A',0,'F',1], [4,'E',0,'C',1],
    [5,'B',0,'G',1], [6,'F',1,'D',1], [7,'C',1,'A',1],
  ] as const)('resolves major and minor tonic spelling at fifths %s', (fifths, majorStep, majorAlter, minorStep, minorAlter) => {
    for (const [mode, step, alter] of [['major', majorStep, majorAlter], ['minor', minorStep, minorAlter]] as const) {
      const [event] = notes(score([[n(step, alter, 4, { attributes: { ...attrs, keys: { '*': { fifths, mode } } } })]]))
      expect(event).toMatchObject({ degree: 1, alteration: 0, octaveShift: 0, tonality: { tonic: { step, alter }, mode } })
    }
  })

  it('retains enharmonic spelling and computes octave dots by tonic boundaries', () => {
    expect(notes(score([[n('C', 1), n('D', -1)]])).map((e) => [e.degree, e.alteration])).toEqual([[1,1],[2,-1]])
    const input = score([[n('F', 1, 4), n('G',0,4), n('C',0,5), n('G',0,6), n('G',0,2)]])
    const result = notes(input, { tonality: { source: 'manual', tonic: { step: 'G', alter: 0 }, mode: 'major' } })
    expect(result.map((e) => [e.degree, e.octaveShift])).toEqual([[7,-1],[1,0],[4,0],[1,2],[1,-2]])
    expect(notes(score([[n('B',1,4), n('C',-1,5)]])).map((e) => [e.degree,e.octaveShift,e.alteration])).toEqual([[7,0,1],[1,1,-1]])
  })

  it('supports both explicit minor bases and altered minor scale degrees', () => {
    const input = score([[n('A'), n('C',0,5), n('F',0,5), n('G',0,5), n('G',1,5)]])
    const tonality = { source: 'manual', tonic: { step: 'A', alter: 0 }, mode: 'minor' } as const
    expect(notes(input, { tonality }).map((e) => e.alteration)).toEqual([0,0,0,0,1])
    expect(notes(input, { tonality, minorBasis: 'major-intervals' }).map((e) => e.alteration)).toEqual([0,-1,-1,-1,0])
  })

  it('requires key/mode decisions unless a manual interpretation is supplied', () => {
    const keyCases: Record<string, KeySignature>[] = [{}, { '*': { fifths: 0, mode: 'unknown' } }, { '*': { fifths: 0, mode: 'dorian' } }]
    for (const keys of keyCases) {
      const input = score([[n('C',0,4,{ attributes: { ...attrs, keys } })]])
      expect(convertScore(input, options).status).toBe('needs-decision')
      expect(notes(input, { tonality: { source: 'manual', tonic: { step: 'D', alter: 0 }, mode: 'major' } })[0]).toMatchObject({ degree: 7, octaveShift: -1, alteration: -1 })
    }
  })

  it('uses staff-specific keys and event-level key changes', () => {
    const keyed = { ...attrs, keys: { '*': { fifths: 0, mode: 'major' }, '2': { fifths: 1, mode: 'major' } } }
    const result = notes(score([[n('F',1), n('F',1,5,{ attributes: keyed, staff: 2 })]]))
    expect(result.map((e) => [e.degree, e.alteration, e.displayAccidental])).toEqual([[4,1,'sharp'],[7,0,null]])
  })

  it('rejects microtones, unsupported alterations, and out-of-range key signatures', () => {
    for (const input of [score([[n('C',0.5)]]), score([[n('C',3)]]), score([[n('C',0,4,{ attributes: { ...attrs, keys: { '*': { fifths: 8, mode: 'major' } } } })]])]) {
      const result = convertScore(input, options)
      expect(result.status).toBe('unsupported')
      expect(result).not.toHaveProperty('value')
      expect(result.diagnostics[0].source).toBeDefined()
    }
  })
})
