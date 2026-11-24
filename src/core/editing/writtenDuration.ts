import { add, divide, rational } from '../model/rational'

export const EDITABLE_TYPES = ['whole','half','quarter','eighth','16th','32nd','64th'] as const
export function writtenDuration(type: string, dots: number) {
  const index = EDITABLE_TYPES.indexOf(type as typeof EDITABLE_TYPES[number])
  if (index < 0 || !Number.isInteger(dots) || dots < 0 || dots > 2) throw new RangeError('不支持的音符时值或附点数量。')
  let duration = index < 2 ? rational(4 / 2 ** index) : rational(1,2 ** (index - 2))
  let portion = duration
  for (let i = 0; i < dots; i++) { portion = divide(portion,rational(2)); duration = add(duration,portion) }
  return duration
}
