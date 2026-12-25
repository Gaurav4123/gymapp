import { expect, test } from 'vitest'
import { equipment, exercise, library } from '.'

test('knows the equipment of every exercise', () => {
  expect(equipment).toEqual(['Body weight', 'Dumbbell', 'Barbell', 'Kettlebell', 'Cable', 'Machine', 'Band', 'Suspension', 'Other'])
  for (const e of library) expect(equipment, e.id).toContain(e.gear)
  expect(library.filter((e) => /kettlebell/.test(e.id) && e.gear !== 'Kettlebell')).toEqual([])
})

test.each([
  ['Body weight', ['pull-ups', 'push-up', 'windshield-wipers', 'elbow-side-plank', 'parallel-bar-dips', 'trail-run', 'decline-crunch', 'freestyle-swim']],
  ['Dumbbell', ['dumbbell-bench-press', 'arnold-press', 'zottman-curl', 'floor-press']],
  ['Barbell', ['barbell-squat', 'front-squat', 'pendlay-row', 'ez-bar-preacher-curl', 'barbell-banded-back-squat', 'meadows-row']],
  ['Kettlebell', ['kettlebell-swing', 'prying-goblet-squat']],
  ['Cable', ['lat-pulldown', 'cable-single-leg-laying-leg-curl', 'bayesian-curl', 'machine-seated-cable-row', 'cable-rope-face-pulls']],
  ['Machine', ['seated-leg-curl', 'reverse-pec-deck', 'smith-machine-squat', 'single-leg-press', 'incline-treadmill-walk', 'chest-supported-t-bar-row']],
  ['Band', ['band-curl', 'banded-monster-walk', 'banded-eccentric-tibialis-raise', 'band-seated-pulldown']],
  ['Suspension', ['suspension-row']],
  ['Other', ['backpack-row', 'battle-ropes', 'stability-ball-leg-curl', 'plate-front-raise', 'jump-rope']],
])('%s', (gear, ids) => {
  expect(ids.map((id) => [id, exercise(id)?.gear])).toEqual(ids.map((id) => [id, gear]))
})
