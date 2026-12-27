import { expect, test } from 'vitest'
import { foods, parse } from './protein'

test('offers chicken once, as breast per 100 g', () => {
  expect(foods.filter((f) => /chicken/i.test(f.name))).toEqual([{ name: 'Chicken', portion: '100 g cooked breast', grams: 31 }])
})

test('does not list chicken twice for somebody who logged it under its earlier name', () => {
  const entries = [{ id: 'a', day: '2026-01-05', name: 'Chicken breast', grams: 31 }]
  const log = parse(JSON.stringify({ goal: 140, weight: 70, entries }))
  expect(log.entries).toEqual(entries)
  expect(log.foods).toEqual([])
})
