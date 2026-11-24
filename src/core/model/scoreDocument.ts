import type { Rational } from './rational'

export interface SourceRef {
  readonly partId: string
  readonly measureIndex: number
  readonly measureNumber: string
  readonly childIndex: number
  readonly eventIndex?: number
}

export interface ScoreDiagnostic {
  readonly code: string
  readonly severity: 'error' | 'warning'
  readonly message: string
  readonly source?: SourceRef
}

export type ScoreResult<T> =
  | { readonly status: 'ok'; readonly value: T; readonly diagnostics: readonly ScoreDiagnostic[] }
  | { readonly status: 'invalid' | 'unsupported'; readonly diagnostics: readonly ScoreDiagnostic[] }

export interface KeySignature { readonly fifths: number; readonly mode: string }
export type TimeSignature =
  | { readonly kind: 'metered'; readonly groups: readonly { readonly beats: readonly number[]; readonly beatType: number }[]; readonly symbol: string | null }
  | { readonly kind: 'unmetered' }
export interface Clef { readonly sign: string; readonly line: number | null; readonly octaveChange: number }
export interface AttributeState {
  readonly divisions: Rational | null
  readonly staves: number
  /** '*' applies to all staves; numeric strings identify staff overrides. */
  readonly keys: Readonly<Record<string, KeySignature>>
  readonly times: Readonly<Record<string, TimeSignature>>
  readonly clefs: Readonly<Record<string, Clef>>
}
export type AttributePatch = Partial<AttributeState>
export interface AttributeChange { readonly onsetQ: Rational; readonly source: SourceRef; readonly patch: AttributePatch }
export interface Pitch { readonly step: 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'; readonly alter: number; readonly octave: number }
export interface WrittenDuration { readonly type: string | null; readonly dots: number }
export interface TimeModification {
  readonly actualNotes: number
  readonly normalNotes: number
  readonly normalType: string | null
  readonly normalDots: number
}
export interface TupletPortion { readonly number: number | null; readonly type: string | null; readonly dots: number }
export interface TupletMark {
  readonly type: 'start' | 'stop'
  readonly number: number
  readonly actual: TupletPortion | null
  readonly normal: TupletPortion | null
}
interface EventBase {
  readonly id: string
  readonly source: SourceRef
  readonly voiceId: string
  readonly staff: number
  readonly onsetQ: Rational
  readonly durationQ: Rational
  readonly sourceDuration: Rational
  readonly divisions: Rational
  readonly written: WrittenDuration
  readonly timeModification?: TimeModification
  readonly tupletMarks?: readonly TupletMark[]
  readonly attributes: AttributeState
}
export interface NoteEvent extends EventBase {
  readonly kind: 'note'
  readonly pitch: Pitch
  readonly accidental: string | null
  readonly chordOf: string | null
  readonly ties: readonly ('start' | 'stop')[]
  /** Written ties are separate from sounding <tie> endpoints. Older models may omit this. */
  readonly notationTies?: readonly ('start' | 'stop')[]
}
export interface RestEvent extends EventBase { readonly kind: 'rest'; readonly measureRest: boolean }
export type ScoreEvent = NoteEvent | RestEvent
export interface CursorMove {
  readonly kind: 'backup' | 'forward'
  readonly source: SourceRef
  readonly fromQ: Rational
  readonly toQ: Rational
  readonly durationQ: Rational
  readonly voiceId: string | null
  readonly staff: number | null
}
export interface ScoreMeasure {
  readonly id: string
  readonly index: number
  readonly number: string
  readonly implicit: boolean
  readonly attributes: AttributeState
  readonly attributeChanges: readonly AttributeChange[]
  readonly events: readonly ScoreEvent[]
  readonly cursorMoves: readonly CursorMove[]
  readonly durationQ: Rational
  readonly nominalDurationQ: Rational | null
}
export interface ScorePart {
  readonly id: string
  readonly name: string
  readonly voiceIds: readonly string[]
  readonly measures: readonly ScoreMeasure[]
}
export interface ScoreDocument {
  readonly schemaVersion: 1
  readonly musicXmlVersion: string | null
  readonly title: string | null
  readonly parts: readonly ScorePart[]
}
export interface VoiceSelection { readonly partId: string; readonly voiceId: string }
export interface SelectedVoice {
  readonly partId: string
  readonly voiceId: string
  readonly measures: readonly ScoreMeasure[]
}
