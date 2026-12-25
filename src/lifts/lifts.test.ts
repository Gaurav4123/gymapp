import { expect, test } from 'vitest'
import { describeSets, empty, type LiftSet, merge, needsWeight, parse, perDumbbell, sessions, suggest } from './lifts'

let n = 0
const set = (day: string, weight: number, reps: number, exercise = 'curl'): LiftSet => ({ id: `s${++n}`, day, exercise, weight, reps })
const target = { min: 8 }

test('groups the sets of one exercise by date, newest first, with totals', () => {
  const log = { sets: [set('2026-01-05', 20, 10), set('2026-01-05', 20, 8), set('2026-01-12', 22.5, 9), set('2026-01-12', 60, 5, 'squat')] }
  const found = sessions(log, 'curl')
  expect(found.map((s) => [s.day, s.sets.length, s.reps, s.volume])).toEqual([['2026-01-12', 1, 9, 202.5], ['2026-01-05', 2, 18, 360]])
})

test('starts from the first set of last time', () => {
  const log = { sets: [set('2026-01-05', 20, 10), set('2026-01-05', 17.5, 8)] }
  expect(suggest(log, 'curl', '2026-01-12', target)).toEqual({ weight: 20, reps: 10 })
})

test('repeats the set you just did', () => {
  const log = { sets: [set('2026-01-05', 20, 10), set('2026-01-12', 22.5, 8)] }
  expect(suggest(log, 'curl', '2026-01-12', target)).toEqual({ weight: 22.5, reps: 8 })
})

test('starts with no weight and the low end of the reps when there is no history', () => {
  expect(suggest(empty, 'curl', '2026-01-12', target)).toEqual({ weight: 0, reps: 8 })
})

test('writes sets in short form', () => {
  const s = (weight: number, reps: number) => set('2026-01-05', weight, reps)
  expect(describeSets([s(20, 10), s(20, 10), s(22.5, 8)], 'reps')).toBe('20 kg × 10, 10 and 22.5 kg × 8')
  expect(describeSets([s(0, 8), s(0, 6)], 'reps')).toBe('8, 6 reps')
  expect(describeSets([s(0, 8), s(5, 6)], 'reps')).toBe('no weight × 8 and 5 kg × 6')
  expect(describeSets([s(0, 20)], 'min')).toBe('20 min')
  expect(describeSets([s(24, 40)], 'sec')).toBe('24 kg × 40 sec')
})

test('joins a backup without losing or doubling sets', () => {
  const [a, b, c] = [set('2026-01-05', 20, 10), set('2026-01-06', 20, 10), set('2026-01-07', 20, 10)]
  expect(merge({ sets: [b, c] }, { sets: [a, b] }).sets.map((s) => s.id).sort()).toEqual([a.id, b.id, c.id].sort())
})

test('reads back what it saved and drops damaged sets', () => {
  const log = { sets: [set('2026-01-05', 0, 10)] }
  expect(parse(JSON.stringify(log))).toEqual(log)
  expect(parse('{oops')).toEqual(empty)
  expect(parse(JSON.stringify({ sets: [null, { id: 'x' }, { ...log.sets[0], reps: -1 }, log.sets[0]] }))).toEqual(log)
})

test('asks for a weight only when there is something to load', () => {
  for (const id of ['barbell-squat', 'lat-pulldown', 'bayesian-curl', 'seated-leg-curl', 'standing-calf-raise-machine', 'dumbbell-side-bend']) expect(needsWeight(id), id).toBe(true)
  for (const id of ['pull-ups', 'chin-ups', 'parallel-bar-dips', 'elbow-side-plank', 'dumbbell-russian-twist', 'machine-assisted-pull-up', 'crunches']) expect(needsWeight(id), id).toBe(false)
})

test('knows when the weight is for each of two dumbbells', () => {
  for (const id of ['dumbbell-bench-press', 'dumbbell-incline-curl']) expect(perDumbbell(id), id).toBe(true)
  for (const id of ['dumbbell-side-bend', 'dumbbell-suitcase-carry', 'dumbbell-goblet-squat', 'barbell-curl']) expect(perDumbbell(id), id).toBe(false)
})
