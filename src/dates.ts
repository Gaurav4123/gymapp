import { dateOf, dayKey } from './protein/protein'

/** For example "Friday 25 December", with the year when it is another one. */
export function longDate(day: string) {
  const year = day.slice(0, 4) === dayKey().slice(0, 4) ? undefined : 'numeric'
  return dateOf(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year }).replace(',', '')
}
