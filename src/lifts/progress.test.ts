import { expect, test } from 'vitest'
import type { LiftSet } from './lifts'
import { progress, scale, trained } from './progress'

let n = 0
const set = (day: string, weight: number, reps: number, exercise = 'barbell-squat'): LiftSet => ({ id: String(n++), day, exercise, weight, reps })

test('shows the heaviest weight of each date, oldest first', () => {
  const log = { sets: [set('2026-01-12', 65, 6), set('2026-01-05', 60, 10), set('2026-01-05', 62.5, 8)] }
  const { measure, points } = progress(log, 'barbell-squat')
  expect(measure).toBe('weight')
  expect(points.map((p) => [p.day, p.value])).toEqual([['2026-01-05', 62.5], ['2026-01-12', 65]])
})

test('shows the best count for exercises without weight', () => {
  const log = { sets: [set('2026-01-05', 0, 8, 'pull-ups'), set('2026-01-05', 0, 6, 'pull-ups'), set('2026-01-12', 0, 9, 'pull-ups')] }
  expect(progress(log, 'pull-ups')).toMatchObject({ measure: 'count', points: [{ value: 8 }, { value: 9 }] })
})

test('lists every exercise once, the last trained first', () => {
  const log = { sets: [set('2026-01-05', 60, 5), set('2026-01-07', 0, 8, 'pull-ups'), set('2026-01-06', 60, 5)] }
  expect(trained(log)).toEqual(['pull-ups', 'barbell-squat'])
})

test('makes a scale with round steps around the values', () => {
  expect(scale([60, 72.5])).toEqual([60, 65, 70, 75])
  expect(scale([8, 9])).toEqual([8, 9])
  const flat = scale([20, 20])
  expect(flat[0]).toBeLessThan(20)
  expect(flat.at(-1)).toBeGreaterThan(20)
  expect(scale([1, 1])[0]).toBeGreaterThanOrEqual(0)
})
