import { type LiftLog, type LiftSet, sessions } from './lifts'

export interface Point {
  day: string
  value: number
  sets: LiftSet[]
}

/** The best of each date, oldest first: the heaviest weight, or the best count where no weight was used. */
export function progress(log: LiftLog, exercise: string): { measure: 'weight' | 'count'; points: Point[] } {
  const all = sessions(log, exercise).reverse()
  const measure = all.some((s) => s.sets.some((x) => x.weight > 0)) ? 'weight' : 'count'
  return { measure, points: all.map(({ day, sets }) => ({ day, sets, value: Math.max(...sets.map((s) => (measure === 'weight' ? s.weight : s.reps))) })) }
}

/** Every exercise in the log, the last trained first. */
export function trained(log: LiftLog) {
  const last = new Map<string, string>()
  for (const s of log.sets) if (s.day > (last.get(s.exercise) ?? '')) last.set(s.exercise, s.day)
  return [...last].sort(([, a], [, b]) => (a < b ? 1 : a > b ? -1 : 0)).map(([exercise]) => exercise)
}

function roundStep(size: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, size)))
  return power * [1, 2, 5, 10].find((n) => n * power >= size)!
}

/** Round numbers for the axis, from below the lowest value to above the highest. */
export function scale(values: number[]) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = roundStep(high > low ? (high - low) / 3 : high / 10)
  const from = high > low ? Math.floor(low / step) : Math.max(0, Math.floor(low / step) - 1)
  const to = high > low ? Math.ceil(high / step) : Math.ceil(high / step) + 1
  return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step)
}
