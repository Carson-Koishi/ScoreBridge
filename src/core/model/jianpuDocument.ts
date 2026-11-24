import type { Rational } from './rational'
import type { Pitch, ScoreDiagnostic, SourceRef, TimeSignature, VoiceSelection } from './scoreDocument'

export type Mode = 'major' | 'minor'
export interface Tonic { readonly step: Pitch['step']; readonly alter: number }
export interface Tonality { readonly tonic: Tonic; readonly mode: Mode }
export interface ConversionOptions {
  readonly selection: VoiceSelection
  readonly tonality: { readonly source: 'score' } | ({ readonly source: 'manual' } & Tonality)
  readonly referenceTonicOctave: number
  readonly minorBasis: 'natural-minor' | 'major-intervals'
  readonly accidentalPolicy: 'measure' | 'explicit'
}
export type DisplayAccidental = 'double-flat' | 'flat' | 'natural' | 'sharp' | 'double-sharp' | null
export interface JianpuRhythm {
  readonly kind: 'written' | 'measure-rest'
  readonly baseType: string | null
  readonly baseDurationQ: Rational
  readonly augmentationDots: number
  readonly underlines: number
  /** Long notes only. Long-rest glyph segmentation belongs to layout. */
  readonly extensionCount: number
}
interface JianpuEventBase {
  readonly eventId: string
  readonly source: SourceRef
  readonly staff: number
  readonly onsetQ: Rational
  readonly durationQ: Rational
  readonly rhythm: JianpuRhythm
  readonly tonality: Tonality
  readonly time: TimeSignature | null
}
export interface JianpuNote extends JianpuEventBase {
  readonly kind: 'note'
  readonly degree: 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** Positive = dots above; negative = dots below. */
  readonly octaveShift: number
  readonly alteration: number
  readonly displayAccidental: DisplayAccidental
  readonly sourcePitch: Pitch
}
export interface JianpuRest extends JianpuEventBase { readonly kind: 'rest'; readonly digit: 0 }
export type JianpuEvent = JianpuNote | JianpuRest
export interface JianpuTie { readonly fromEventId: string; readonly toEventId: string }
export interface JianpuTuplet {
  readonly id: string
  readonly actualNotes: number
  readonly normalNotes: number
  readonly eventIds: readonly string[]
}
export interface JianpuMeasure {
  readonly id: string
  readonly number: string
  readonly index: number
  readonly implicit: boolean
  readonly durationQ: Rational
  readonly nominalDurationQ: Rational | null
  readonly events: readonly JianpuEvent[]
}
export interface JianpuDocument {
  readonly schemaVersion: 1
  readonly title: string | null
  readonly options: ConversionOptions
  readonly measures: readonly JianpuMeasure[]
  readonly ties: readonly JianpuTie[]
  readonly tuplets?: readonly JianpuTuplet[]
}
export type ConversionResult =
  | { readonly status: 'ok'; readonly value: JianpuDocument; readonly diagnostics: readonly ScoreDiagnostic[] }
  | { readonly status: 'invalid' | 'unsupported' | 'needs-decision'; readonly diagnostics: readonly ScoreDiagnostic[] }
