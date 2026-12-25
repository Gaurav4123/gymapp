import { expect, test } from 'vitest'
import { due, parse } from './reminder'

const none = { saved: null, skipped: null }

test('asks for a backup on Saturday and Sunday, once there is something to lose', () => {
  expect(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].map((d) => due(d, none, true))).toEqual([false, true, true, false])
  expect(due('2026-12-26', none, false)).toBe(false)
})

test('is quiet for the rest of the weekend after a backup or "Not now", and back the next one', () => {
  for (const state of [{ ...none, saved: '2026-12-26' }, { ...none, skipped: '2026-12-26' }]) {
    expect(due('2026-12-26', state, true)).toBe(false)
    expect(due('2026-12-27', state, true)).toBe(false)
    expect(due('2027-01-02', state, true)).toBe(true)
  }
  expect(due('2026-12-26', { ...none, saved: '2026-12-25' }, true)).toBe(true)
})

test('starts fresh from damaged data', () => {
  expect(parse('{oops')).toEqual(none)
  expect(parse('{"saved":5,"skipped":"2026-12-26"}')).toEqual({ saved: null, skipped: '2026-12-26' })
})
