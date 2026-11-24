import type { ConversionOptions, DisplayAccidental, JianpuNote } from '../model/jianpuDocument'

const SYMBOLS: Readonly<Record<number, Exclude<DisplayAccidental, null>>> = {
  '-2': 'double-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp',
}

/** A new instance per conversion; no module-level mutable state. */
export class AccidentalState {
  private readonly alterations = new Map<string, number>()
  constructor(private readonly policy: ConversionOptions['accidentalPolicy']) {}
  reset() { this.alterations.clear() }
  display(pitch: Pick<JianpuNote, 'degree' | 'octaveShift' | 'alteration'>, tiedContinuation: boolean): DisplayAccidental {
    if (this.policy === 'explicit') return pitch.alteration === 0 ? null : SYMBOLS[pitch.alteration]
    // A continuation across the barline does not set the state for new attacks.
    if (tiedContinuation) return null
    const key = `${pitch.degree}:${pitch.octaveShift}`
    const before = this.alterations.get(key) ?? 0
    this.alterations.set(key, pitch.alteration)
    return before === pitch.alteration ? null : SYMBOLS[pitch.alteration]
  }
}
