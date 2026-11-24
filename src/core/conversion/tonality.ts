import type { ConversionOptions, Tonality } from '../model/jianpuDocument'
import type { KeySignature, SourceRef } from '../model/scoreDocument'
import { fail } from './diagnostics'

export const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
export const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 } as const
export const mod = (n: number, divisor: number) => ((n % divisor) + divisor) % divisor

export function validateOptions(options: ConversionOptions) {
  const source = options?.tonality?.source
  const manual = source === 'manual' ? options.tonality : null
  if (!options?.selection?.partId || !options.selection.voiceId ||
      !Number.isInteger(options.referenceTonicOctave) || options.referenceTonicOctave < 0 || options.referenceTonicOctave > 9 ||
      !['natural-minor', 'major-intervals'].includes(options.minorBasis) ||
      !['measure', 'explicit'].includes(options.accidentalPolicy) ||
      (source !== 'score' && source !== 'manual') ||
      (manual && (!manual.tonic || !STEPS.includes(manual.tonic.step) || !Number.isInteger(manual.tonic.alter) ||
        Math.abs(manual.tonic.alter) > 1 || !['major', 'minor'].includes(manual.mode)))) {
    fail('INVALID_CONVERSION_OPTIONS', '必须明确选择声部、调性来源、小调基准、参考主音八度及变音显示策略。', undefined, 'invalid')
  }
}

export function resolveTonality(key: KeySignature | undefined, options: ConversionOptions, source: SourceRef): Tonality {
  if (options.tonality.source === 'manual') return { tonic: { ...options.tonality.tonic }, mode: options.tonality.mode }
  if (!key || (key.mode !== 'major' && key.mode !== 'minor')) {
    fail('UNKNOWN_TONALITY', '缺少已知的大调/小调信息，请显式选择主音和调式。', source, 'needs-decision')
  }
  if (!Number.isInteger(key.fifths) || Math.abs(key.fifths) > 7) fail('UNSUPPORTED_KEY', '当前支持 -7 至 7 的传统调号。', source)
  const minor = key.mode === 'minor'
  const step = STEPS[mod(4 * key.fifths + (minor ? 5 : 0), 7)]
  const pitchClass = mod(7 * key.fifths + (minor ? 9 : 0), 12)
  const alter = mod(pitchClass - SEMITONES[step] + 6, 12) - 6
  return { tonic: { step, alter }, mode: key.mode }
}

export function tonalityId(tonality: Tonality): string {
  return `${tonality.tonic.step}:${tonality.tonic.alter}:${tonality.mode}`
}
