import type { ConversionOptions, JianpuNote, Tonality } from '../model/jianpuDocument'
import type { Pitch, SourceRef } from '../model/scoreDocument'
import { fail } from './diagnostics'
import { mod, SEMITONES, STEPS } from './tonality'

export function pitchNumber(pitch: Pitch): number {
  return 12 * (pitch.octave + 1) + SEMITONES[pitch.step] + pitch.alter
}

export function convertPitch(pitch: Pitch, tonality: Tonality, options: ConversionOptions, source: SourceRef) {
  if (!STEPS.includes(pitch.step) || !Number.isInteger(pitch.octave) || pitch.octave < 0 || pitch.octave > 9) {
    fail('INVALID_PITCH', '音高需要有效音名和 0–9 的整数八度。', source, 'invalid')
  }
  if (!Number.isInteger(pitch.alter) || Math.abs(pitch.alter) > 2) fail('UNSUPPORTED_ALTERATION', '当前转换支持整数半音及重升重降，不支持微分音。', source)
  const distance = 7 * (pitch.octave - options.referenceTonicOctave) + STEPS.indexOf(pitch.step) - STEPS.indexOf(tonality.tonic.step)
  const degree = (mod(distance, 7) + 1) as JianpuNote['degree']
  const octaveShift = Math.floor(distance / 7)
  const intervals = tonality.mode === 'minor' && options.minorBasis === 'natural-minor' ? [0,2,3,5,7,8,10] : [0,2,4,5,7,9,11]
  const tonicPitch = pitchNumber({ ...tonality.tonic, octave: options.referenceTonicOctave })
  const alteration = pitchNumber(pitch) - (tonicPitch + 12 * octaveShift + intervals[degree - 1])
  if (Math.abs(alteration) > 2) fail('UNSUPPORTED_ALTERATION', '目标记谱需要超过重升/重降的变音，请选择其他主音。', source)
  return { degree, octaveShift, alteration }
}
