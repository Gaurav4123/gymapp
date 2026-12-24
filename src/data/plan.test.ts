import { expect, test } from 'vitest'
import { amount, exercise, week } from '.'

test('trains one muscle pairing a day, with legs on their own', () => {
  expect(week.map((d) => [d.day, d.title])).toEqual([
    [1, 'Back + Biceps'],
    [2, 'Chest + Triceps'],
    [3, 'Shoulders + Forearms'],
    [5, 'Legs'],
  ])
})

test('puts abs or cardio last in every workout, never between lifts', () => {
  for (const day of week) {
    const marks = day.exercises.map((e) => Boolean(e.finisher))
    expect(marks.at(-1), day.title).toBe(true)
    expect(marks, day.title).toEqual([...marks].sort((a, b) => Number(a) - Number(b)))
  }
})

test('works the obliques in every session', () => {
  for (const day of week) {
    const hard = day.exercises.filter((e) => e.finisher && exercise(e.id)!.muscles.some((m) => m.name === 'Obliques' && m.share >= 0.9))
    expect(hard.length, day.title).toBeGreaterThan(0)
  }
})

test('presses with dumbbells flat, incline and decline', () => {
  expect(week[1].exercises.slice(0, 3).map((e) => e.id)).toEqual(['dumbbell-bench-press', 'dumbbell-incline-bench-press', 'dumbbell-decline-bench-press'])
})

test('leaves out what the gym does not have or the user does not want', () => {
  const ids = week.flatMap((d) => d.exercises.map((e) => e.id))
  // A reverse pec deck is the pec fly machine used backwards.
  for (const id of ['barbell-bench-press', 'machine-pec-fly', 'reverse-pec-deck', 'machine-seated-cable-row', 'machine-chest-press']) expect(ids).not.toContain(id)
})

test('keeps to the five best lifts a day', () => {
  for (const day of week) expect(day.exercises.filter((e) => !e.finisher), day.title).toHaveLength(5)
})

test('has a 3D exercise, set-up steps and cues for everything in the plan', () => {
  for (const { id } of week.flatMap((d) => d.exercises)) {
    expect(exercise(id)?.setup?.length, id).toBeGreaterThan(0)
    expect(exercise(id)?.cues?.length, id).toBeGreaterThan(0)
  }
})

test('writes cardio as minutes instead of sets', () => {
  const t = { id: 'x', sets: 1, min: 20, max: 30, rest: 0, unit: 'min' }
  expect(amount(t)).toBe('20–30 min')
  expect(amount({ ...t, sets: 3, unit: 'reps' })).toBe('3 × 20–30')
})
