import { expect, test } from 'vitest'
import { exercise, library } from '../data'
import { addDay, addExercise, amount, changeTarget, defaultPlan as plan, finisherStart, moveExercise, newTarget, parsePlan, type PlannedDay, removeDay, removeExercise, renameDay, suitsDay, swapExercise, turnOf, workoutOn } from './plan'

const all = plan.flatMap((d) => d.weeks.map((w) => ({ ...w, name: `${d.title}, ${w.focus ?? 'every week'}`, day: d.day })))
const ids = (p: PlannedDay[], date: string) => workoutOn(p, date)?.exercises.map((e) => e.id)
const lifts = (date: string, muscles: string[]) => {
  const { exercises } = workoutOn(plan, date)!
  return exercises.slice(0, finisherStart(exercises)).filter((e) => muscles.includes(exercise(e.id)!.muscles[0].name)).length
}

test('trains the agreed split', () => {
  expect(plan.map((d) => [d.day, d.title])).toEqual([[1, 'Back + Biceps'], [2, 'Chest + Triceps'], [3, 'Shoulders + Forearms'], [5, 'Legs'], [6, 'Obliques + Cardio']])
})

test('counts the week of 21 December 2026 as the back week and changes every Monday', () => {
  expect(['2026-12-21', '2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04', '2026-12-14'].map(turnOf)).toEqual([0, 0, 1, 1, 0, 1])
  expect(workoutOn(plan, '2026-12-21')!.focus).toBe('Back')
  expect(workoutOn(plan, '2026-12-28')!.focus).toBe('Biceps')
})

test.each([
  ['2026-12-21', ['Lats', 'Upper Back'], ['Biceps']],
  ['2026-12-22', ['Chest'], ['Triceps']],
  ['2026-12-23', ['Front Delts', 'Side Delts', 'Rear Delts'], ['Forearms']],
])('does 4 + 2 lifts on %s and 4 for the arms a week later', (date, first, second) => {
  const later = `2026-12-${Number(date.slice(8)) + 7}`
  expect([lifts(date, first), lifts(date, second)]).toEqual([4, 2])
  // Rear delts have a lift of their own in both weeks.
  expect([lifts(later, first), lifts(later, second)]).toEqual([first.includes('Rear Delts') ? 3 : 2, 4])
})

const direct = (date: string, muscles: string[]) =>
  workoutOn(plan, date)!.exercises.filter((e) => muscles.includes(exercise(e.id)!.muscles[0].name)).reduce((n, e) => n + e.sets, 0)

test.each([
  ['2026-12-28', ['Lats', 'Upper Back'], ['Biceps'], 49],
  ['2026-12-29', ['Chest'], ['Triceps'], 63],
  ['2026-12-30', ['Front Delts', 'Side Delts', 'Rear Delts'], ['Forearms'], 46],
])('gives the big muscle and the arms about 10 direct sets on %s, in the same time as before', (date, big, arms, before) => {
  for (const muscles of [big, arms]) {
    expect(direct(date, muscles)).toBeGreaterThanOrEqual(8)
    expect(direct(date, muscles)).toBeLessThanOrEqual(10)
  }
  // About 40 seconds for a set of reps, then the rest.
  const seconds = workoutOn(plan, date)!.exercises.reduce((n, e) => n + e.sets * ((e.unit === 'reps' ? 40 : e.unit === 'sec' ? e.max : 60 * e.max) + e.rest), 0)
  expect(Math.round(seconds / 60)).toBeLessThanOrEqual(before)
})

test('trains the rear delts with flys in both shoulder weeks', () => {
  for (const date of ['2026-12-23', '2026-12-30']) expect(ids(plan, date)).toContain('dumbbell-rear-delt-fly')
})

test('knows the workout of any date and has none on rest days', () => {
  expect(workoutOn(plan, '2027-06-04')!.title).toBe('Legs')
  expect(workoutOn(plan, '2027-06-06')).toBeUndefined()
})

test('works the obliques in every workout', () => {
  for (const w of all) expect(w.exercises.some((e) => exercise(e.id)!.muscles.some((m) => m.name === 'Obliques' && m.share >= 0.9)), w.name).toBe(true)
})

test('leaves out what the user does not have or want', () => {
  const used = all.flatMap((w) => w.exercises.map((e) => e.id))
  for (const id of ['cable-pallof-press', 'pallof-press', 'dumbbell-decline-bench-press', 'barbell-bench-press', 'machine-pec-fly', 'reverse-pec-deck', 'machine-seated-cable-row', 'machine-chest-press']) expect(used).not.toContain(id)
})

test('has set-up steps and cues for the whole starting plan', () => {
  for (const { id } of all.flatMap((w) => w.exercises)) expect(exercise(id)?.setup.length && exercise(id)?.cues.length, id).toBeTruthy()
})

test('finds where the abs and cardio at the end begin', () => {
  const t = (id: string, unit = 'reps') => ({ ...newTarget(id), unit })
  expect(finisherStart([t('pull-ups'), t('kneeling-cable-crunch'), t('incline-treadmill-walk', 'min')])).toBe(1)
  expect(finisherStart([t('kneeling-cable-crunch'), t('pull-ups')])).toBe(2)
  expect(finisherStart([t('elbow-side-plank')])).toBe(0)
})

test('swaps an exercise only in the version of the day that is shown', () => {
  const next = swapExercise(plan, 1, 0, 'pull-ups', 'machine-assisted-pull-up')
  expect(ids(next, '2026-12-21')![0]).toBe('machine-assisted-pull-up')
  expect(ids(next, '2026-12-28')).toEqual(ids(plan, '2026-12-28'))
  expect(ids(plan, '2026-12-21')![0]).toBe('pull-ups')
})

test('keeps sets and rest on a swap, and starts fresh when the new one is counted in time', () => {
  const at = (p: PlannedDay[]) => workoutOn(p, '2026-12-21')!.exercises[0]
  expect(at(swapExercise(plan, 1, 0, 'pull-ups', 'lat-pulldown'))).toMatchObject({ sets: 4, min: 5, rest: 150, unit: 'reps' })
  expect(at(swapExercise(plan, 1, 0, 'pull-ups', 'front-plank-on-elbows'))).toEqual(newTarget('front-plank-on-elbows'))
})

test('adds a lift before the abs, and abs at the end', () => {
  const lift = ids(addExercise(plan, 5, 0, 'machine-leg-press'), '2026-12-25')!
  expect(lift.indexOf('machine-leg-press')).toBe(5)
  expect(ids(addExercise(plan, 5, 0, 'crunches'), '2026-12-25')!.at(-1)).toBe('crunches')
})

test('does not add an exercise twice', () => {
  expect(ids(addExercise(plan, 5, 0, 'barbell-squat'), '2026-12-25')).toEqual(ids(plan, '2026-12-25'))
})

test('moves, removes and changes an exercise', () => {
  const before = ids(plan, '2026-12-25')!
  expect(ids(moveExercise(plan, 5, 0, before[1], -1), '2026-12-25')!.slice(0, 2)).toEqual([before[1], before[0]])
  expect(ids(moveExercise(plan, 5, 0, before[0], -1), '2026-12-25')).toEqual(before)
  expect(ids(removeExercise(plan, 5, 0, before[0]), '2026-12-25')).toEqual(before.slice(1))
  expect(workoutOn(changeTarget(plan, 5, 0, before[0], { sets: 5 }), '2026-12-25')!.exercises[0].sets).toBe(5)
})

test('never lets the low end of the range pass the high end', () => {
  const change = (patch: object) => workoutOn(changeTarget(plan, 5, 0, 'barbell-squat', patch), '2026-12-25')!.exercises[0]
  expect(change({ min: 12 })).toMatchObject({ min: 12, max: 12 })
  expect(change({ max: 4 })).toMatchObject({ min: 4, max: 4 })
})

test('turns a rest day into a workout and back', () => {
  const next = addDay(plan, 7, 'Full body')
  expect(next.map((d) => d.day)).toEqual([1, 2, 3, 5, 6, 7])
  expect(workoutOn(next, '2026-12-27')).toMatchObject({ title: 'Full body', exercises: [] })
  expect(removeDay(next, 7)).toEqual(plan)
  expect(workoutOn(renameDay(plan, 5, 'Leg day'), '2026-12-25')!.title).toBe('Leg day')
})

test('counts holds in seconds and cardio in minutes', () => {
  expect(newTarget('front-plank-on-elbows').unit).toBe('sec')
  expect(newTarget('treadmill-run')).toMatchObject({ unit: 'min', sets: 1, rest: 0 })
  expect(newTarget('barbell-curl').unit).toBe('reps')
  expect(amount({ ...newTarget('treadmill-run'), min: 15, max: 20 })).toBe('15–20 min')
  expect(amount({ ...newTarget('barbell-curl'), min: 8, max: 8 })).toBe('3 × 8')
})

test('reads back a saved plan and uses none when it is damaged', () => {
  expect(parsePlan(JSON.stringify(plan))).toEqual(plan)
  for (const text of [null, 'null', '{oops', '[]x', '{"a":1}', '[{"day":9}]']) expect(parsePlan(text)).toBeNull()
  const strange = structuredClone(plan)
  strange[0].weeks[0].exercises[0].id = 'not-in-the-library'
  expect(ids(parsePlan(JSON.stringify(strange))!, '2026-12-21')).toEqual(ids(plan, '2026-12-21')!.slice(1))
})

test('has windshield wipers on the obliques day, and wrist and reverse curls every shoulder week', () => {
  expect(ids(plan, '2026-12-26')).toContain('windshield-wipers')
  for (const date of ['2026-12-23', '2026-12-30']) expect(ids(plan, date)).toEqual(expect.arrayContaining(['barbell-wrist-curl', 'reverse-grip-barbell-curl']))
})

const suited = (p: PlannedDay[], day: number) => {
  const suits = suitsDay(p.find((d) => d.day === day)!)
  return suits && [...new Set(library.filter(suits).map((e) => e.muscles[0].name))].sort()
}

test('knows which exercises suit a day by its name', () => {
  expect(suited(plan, 1)).toEqual(['Biceps', 'Lats', 'Lower Back', 'Traps', 'Upper Back'])
  expect(suited(plan, 2)).toEqual(['Chest', 'Triceps'])
  expect(suited(plan, 3)).toEqual(['Forearms', 'Front Delts', 'Rear Delts', 'Side Delts', 'Traps'])
  expect(suited(plan, 5)).toEqual(['Abductors', 'Adductors', 'Calves', 'Glutes', 'Hamstrings', 'Quads', 'Tibialis'])
  const back = suitsDay(plan[0])!
  expect(back(exercise('butterfly-swim')!), 'cardio on a lifting day').toBe(false)
  const saturday = suitsDay(plan.find((d) => d.day === 6)!)!
  expect(['windshield-wipers', 'treadmill-run', 'barbell-squat'].map((id) => saturday(exercise(id)!))).toEqual([true, true, false])
})

test('goes by the lifts of a day with another name, and by nothing on an empty one', () => {
  expect(suited(renameDay(plan, 2, 'Monster day'), 2)).toEqual(['Chest', 'Triceps'])
  expect(suited(addDay(plan, 4, 'Monster day'), 4)).toBeUndefined()
  expect(suited(addDay(plan, 4, 'Arms'), 4)).toEqual(['Biceps', 'Forearms', 'Triceps'])
  expect(suited(addDay(plan, 4, 'Full body'), 4)).toBeUndefined()
})
