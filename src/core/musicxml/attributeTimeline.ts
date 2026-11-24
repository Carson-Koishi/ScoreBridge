import { compare, rational, type Rational } from '../model/rational'
import type { AttributeChange, AttributePatch, AttributeState } from '../model/scoreDocument'
import { fail } from './diagnostics'

export const emptyAttributes = (): AttributeState => ({ divisions: null, staves: 1, keys: {}, times: {}, clefs: {} })

function mergeScoped<T>(current: Readonly<Record<string, T>>, patch?: Readonly<Record<string, T>>) {
  if (!patch) return current
  // A new all-staves value replaces inherited staff-specific overrides.
  return '*' in patch ? { ...patch } : { ...current, ...patch }
}
export function applyAttributes(state: AttributeState, patch: AttributePatch): AttributeState {
  return {
    divisions: patch.divisions ?? state.divisions,
    staves: patch.staves ?? state.staves,
    keys: mergeScoped(state.keys, patch.keys),
    times: mergeScoped(state.times, patch.times),
    clefs: { ...state.clefs, ...patch.clefs },
  }
}

export function attributeTimeline(inherited: AttributeState, changes: readonly AttributeChange[]) {
  const sorted = [...changes].sort((a, b) => compare(a.onsetQ, b.onsetQ) || a.source.childIndex - b.source.childIndex)
  let previousTime: Rational | null = null
  let written = new Map<string, string>()
  let state = inherited
  let groupBase = inherited
  let groupPatch: AttributePatch = {}
  const snapshots: { onsetQ: Rational; state: AttributeState }[] = []
  for (const change of sorted) {
    if (!previousTime || compare(change.onsetQ, previousTime) !== 0) {
      written = new Map()
      groupBase = state
      groupPatch = {}
    }
    previousTime = change.onsetQ
    for (const [field, value] of Object.entries(change.patch)) {
      const entries = ['keys', 'times', 'clefs'].includes(field) && value !== null && typeof value === 'object'
        ? Object.entries(value) : [['value', value]]
      for (const [scope, item] of entries) {
        const id = `${field}:${scope}`
        const serialized = JSON.stringify(item)
        if (written.has(id) && written.get(id) !== serialized) fail('CONFLICTING_ATTRIBUTES', '同一音乐位置的属性声明互相冲突。', change.source)
        written.set(id, serialized)
      }
    }
    // All declarations at one score position form one change. An all-staves
    // value must not erase a simultaneous staff override merely due to XML order.
    const patch = change.patch
    groupPatch = {
      ...groupPatch, ...patch,
      ...(groupPatch.keys || patch.keys ? { keys: { ...groupPatch.keys, ...patch.keys } } : {}),
      ...(groupPatch.times || patch.times ? { times: { ...groupPatch.times, ...patch.times } } : {}),
      ...(groupPatch.clefs || patch.clefs ? { clefs: { ...groupPatch.clefs, ...patch.clefs } } : {}),
    }
    state = applyAttributes(groupBase, groupPatch)
    snapshots.push({ onsetQ: change.onsetQ, state })
  }
  const at = (position: Rational): AttributeState => {
    // Binary search keeps large scores from repeatedly scanning all changes.
    let low = 0
    let high = snapshots.length
    while (low < high) {
      const mid = (low + high) >>> 1
      if (compare(snapshots[mid].onsetQ, position) <= 0) low = mid + 1
      else high = mid
    }
    return low ? snapshots[low - 1].state : inherited
  }
  return { changes: sorted, at, initial: at(rational(0)), final: state }
}
