import { expect, test } from 'vitest'
import { add, dayKey, empty, goalFor, lastDays, onDay, parse, recentFoods, remove, total } from './protein'

const eat = (day: string, name: string, grams: number, id = name + day) => ({ id, day, name, grams })

test('sets the goal at 2 g per kg, rounded to 5 g', () => {
  expect(goalFor(70)).toBe(140)
  expect(goalFor(82.5)).toBe(165)
})

test('moves a goal from the old 1.8 g formula to the new one, once', () => {
  const old = { goal: 125, weight: 70, entries: [] }
  expect(parse(JSON.stringify(old)).goal).toBe(140)
  expect(parse(JSON.stringify({ ...old, rule: 2 })).goal).toBe(125)
})

test('keeps a goal you typed in yourself', () => {
  expect(parse(JSON.stringify({ goal: 150, weight: 70, entries: [] })).goal).toBe(150)
})

test('uses the local date, not the UTC date', () => {
  expect(dayKey(new Date(2026, 0, 5, 0, 10))).toBe('2026-01-05')
  expect(dayKey(new Date(2026, 0, 5, 23, 50))).toBe('2026-01-05')
})

test('totals only the chosen day', () => {
  const log = [eat('2026-01-05', 'Eggs', 12), eat('2026-01-05', 'Whey', 24), eat('2026-01-06', 'Tofu', 14)].reduce(add, empty)
  expect(total(log, '2026-01-05')).toBe(36)
  expect(onDay(log, '2026-01-06').map((e) => e.name)).toEqual(['Tofu'])
})

test('removes one entry and leaves the same food eaten twice', () => {
  const log = [eat('2026-01-05', 'Eggs', 12, 'a'), eat('2026-01-05', 'Eggs', 12, 'b')].reduce(add, empty)
  expect(onDay(remove(log, 'a'), '2026-01-05').map((e) => e.id)).toEqual(['b'])
})

test('lists the last seven days, oldest first, across a month', () => {
  expect(lastDays('2026-03-02')).toEqual(['2026-02-24', '2026-02-25', '2026-02-26', '2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02'])
})

test('offers your own foods again, newest first, once each, without the built-in ones', () => {
  const log = [eat('2026-01-04', 'Mum’s curry', 20), eat('2026-01-05', 'Protein bar', 15), eat('2026-01-06', 'Mum’s curry', 25), eat('2026-01-06', '2 eggs', 12), eat('2026-01-06', '', 9)].reduce(add, empty)
  expect(recentFoods(log, ['2 eggs'])).toEqual([{ name: 'Mum’s curry', grams: 25 }, { name: 'Protein bar', grams: 15 }])
})

test('reads back what it saved', () => {
  const log = { ...add(empty, eat('2026-01-05', 'Eggs', 12)), goal: 125, weight: 70 }
  expect(log.rule).toBe(2)
  expect(parse(JSON.stringify(log))).toEqual(log)
})

test('starts empty when the saved text is missing or damaged, and drops damaged entries', () => {
  expect(parse(null)).toEqual(empty)
  expect(parse('{oops')).toEqual(empty)
  expect(parse('{"goal":"x","entries":[{"id":"a"},null]}')).toEqual(empty)
})
