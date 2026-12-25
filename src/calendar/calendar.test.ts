import { expect, test } from 'vitest'
import type { LiftSet } from '../lifts/lifts'
import { defaultPlan as plan } from '../plan/plan'
import { monthDays, newBests, onDate, plates, weekDates } from './calendar'

let n = 0
const set = (day: string, exercise: string, weight: number, reps = 10): LiftSet => ({ id: `c${++n}`, day, exercise, weight, reps })

test('lays out a month in weeks that start on Monday', () => {
  const days = monthDays(2027, 1)
  expect(days.slice(0, 5)).toEqual([null, null, null, null, '2027-01-01'])
  expect(days.at(-1)).toBe('2027-01-31')
  expect(monthDays(2028, 2).filter(Boolean)).toHaveLength(29)
})

test('gives each trained date the colour of the workout most sets belong to', () => {
  const log = { sets: [set('2027-01-04', 'pull-ups', 0), set('2027-01-04', 'lat-pulldown', 50), set('2027-01-04', 'barbell-squat', 60), set('2027-01-08', 'barbell-squat', 60)] }
  expect([...plates(log, plan)]).toEqual([['2027-01-04', 'blue'], ['2027-01-08', 'yellow']])
})

test('still marks a date with an exercise that has left the plan', () => {
  expect(plates({ sets: [set('2027-01-04', 'dumbbell-decline-bench-press', 20)] }, plan).get('2027-01-04')).toBe('steel')
})

test('lists the exercises of one date in the order they were done', () => {
  const log = { sets: [set('2027-01-04', 'lat-pulldown', 50), set('2027-01-04', 'pull-ups', 0), set('2027-01-04', 'lat-pulldown', 55), set('2027-01-05', 'pull-ups', 0)] }
  expect(onDate(log, '2027-01-04').map((e) => [e.exercise, e.sets.length])).toEqual([['lat-pulldown', 2], ['pull-ups', 1]])
})

test('finds new best weights, but not on the first time or for the same weight', () => {
  const log = { sets: [set('2027-01-04', 'lat-pulldown', 50), set('2027-01-11', 'lat-pulldown', 55), set('2027-01-18', 'lat-pulldown', 55)] }
  expect(['2027-01-04', '2027-01-11', '2027-01-18'].map((d) => newBests(log, d).has('lat-pulldown'))).toEqual([false, true, false])
})

test('gives Monday to Sunday around a date, across a year', () => {
  const dates = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']
  expect(weekDates('2027-01-03')).toEqual(dates)
  expect(weekDates('2026-12-28')).toEqual(dates)
})

test('uses the colour of the weekday when an exercise is in two workouts', () => {
  // Side planks are in the Wednesday and the Saturday workout.
  const log = { sets: [set('2027-01-06', 'elbow-side-plank', 0), set('2027-01-09', 'elbow-side-plank', 0)] }
  expect([...plates(log, plan).values()]).toEqual(['green', 'ink'])
})
