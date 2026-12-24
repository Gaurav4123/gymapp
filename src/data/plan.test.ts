import { expect, test } from 'vitest'
import { amount, exercise, focusWeek, week, workout, workoutWith } from '.'

const all = week.flatMap((d) => d.weeks.map((w) => ({ ...w, name: `${d.title}, ${w.focus ?? 'every week'}`, day: d.day })))
const obliques = (id: string) => exercise(id)!.muscles.some((m) => m.name === 'Obliques' && m.share >= 0.9)
/** How many lifts have this as their main muscle. */
const lifts = (day: number, turn: number, muscles: string[]) =>
  workout(day, turn)!.exercises.filter((e) => !e.finisher && muscles.includes(exercise(e.id)!.muscles[0].name)).length

test('trains one muscle pairing a day, legs on their own, and obliques on Saturday', () => {
  expect(week.map((d) => [d.day, d.title])).toEqual([
    [1, 'Back + Biceps'],
    [2, 'Chest + Triceps'],
    [3, 'Shoulders + Forearms'],
    [5, 'Legs'],
    [6, 'Obliques + Cardio'],
  ])
})

test.each([
  [1, ['Back', 'Biceps'], ['Lats', 'Upper Back'], ['Biceps']],
  [2, ['Chest', 'Triceps'], ['Chest'], ['Triceps']],
  [3, ['Shoulders', 'Forearms'], ['Front Delts', 'Side Delts', 'Rear Delts'], ['Forearms']],
])('on day %i does 4 + 2 lifts one week and 2 + 4 the next', (day, focus, first, second) => {
  const count = (turn: number) => [lifts(day, turn, first), lifts(day, turn, second)]
  expect(count(0)).toEqual([4, 2])
  expect(count(1)).toEqual([2, 4])
  expect(week.find((d) => d.day === day)!.weeks.map((w) => w.focus)).toEqual(focus)
})

test('keeps legs and obliques the same every week', () => {
  for (const day of [5, 6]) expect(week.find((d) => d.day === day)!.weeks).toHaveLength(1)
})

test('changes focus on Monday, also over New Year, and can be shifted', () => {
  const turn = (y: number, m: number, d: number, shift = 0) => focusWeek(new Date(y, m - 1, d, 0, 5), shift)
  expect(turn(2026, 12, 28)).toBe(0)
  expect(turn(2027, 1, 3)).toBe(0)
  expect(turn(2027, 1, 4)).toBe(1)
  expect(turn(2027, 1, 11)).toBe(0)
  expect(turn(2027, 1, 11, 1)).toBe(1)
})

test('opens an exercise of the other week too', () => {
  expect(workoutWith(1, 'dumbbell-hammer-curl', 0)?.exercises.some((e) => e.id === 'dumbbell-hammer-curl')).toBe(true)
  expect(workoutWith(1, 'barbell-squat', 0)).toBeUndefined()
})

test('works the obliques on five days', () => {
  for (const w of all) expect(w.exercises.some((e) => obliques(e.id)), w.name).toBe(true)
  expect(week).toHaveLength(5)
})

test('has five or six lifts on a lifting day, then abs or cardio', () => {
  for (const w of all.filter((w) => w.day !== 6)) {
    const marks = w.exercises.map((e) => Boolean(e.finisher))
    expect(marks.filter((m) => !m), w.name).toHaveLength(w.day === 5 ? 5 : 6)
    expect(marks.at(-1), w.name).toBe(true)
    expect(marks, w.name).toEqual([...marks].sort((a, b) => Number(a) - Number(b)))
  }
})

test('leaves out what the gym does not have or the user does not want', () => {
  const ids = all.flatMap((w) => w.exercises.map((e) => e.id))
  // A reverse pec deck is the pec fly machine used backwards.
  for (const id of ['dumbbell-decline-bench-press', 'barbell-bench-press', 'machine-pec-fly', 'reverse-pec-deck', 'machine-seated-cable-row', 'machine-chest-press']) expect(ids).not.toContain(id)
})

test('has a 3D exercise, set-up steps and cues for everything in the plan', () => {
  for (const { id } of all.flatMap((w) => w.exercises)) {
    expect(exercise(id)?.setup?.length, id).toBeGreaterThan(0)
    expect(exercise(id)?.cues?.length, id).toBeGreaterThan(0)
  }
})

test('writes cardio as minutes instead of sets', () => {
  const t = { id: 'x', sets: 1, min: 20, max: 30, rest: 0, unit: 'min' }
  expect(amount(t)).toBe('20–30 min')
  expect(amount({ ...t, sets: 3, unit: 'reps' })).toBe('3 × 20–30')
})
