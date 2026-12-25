import type { LiftLog, LiftSet } from '../lifts/lifts'
import type { PlannedDay } from '../plan/plan'
import { dateOf, dayKey } from '../protein/protein'

/** The dates of a month, with null for the empty places before the 1st. Weeks start on Monday. */
export function monthDays(year: number, month: number): (string | null)[] {
  const before = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const count = new Date(year, month, 0).getDate()
  return [...Array<null>(before).fill(null), ...Array.from({ length: count }, (_, i) => dayKey(new Date(year, month - 1, i + 1)))]
}

/** Monday to Sunday of the week that this date is in. */
export function weekDates(day: string) {
  const date = dateOf(day)
  const monday = date.getDate() - ((date.getDay() + 6) % 7)
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(date.getFullYear(), date.getMonth(), monday + i)))
}

/** The workout of that weekday goes first, because some exercises are in more than one. */
function plateOf({ exercise, day }: LiftSet, plan: PlannedDay[]) {
  const found = plan.filter((d) => d.weeks.some((w) => w.exercises.some((e) => e.id === exercise)))
  const weekday = dateOf(day).getDay() || 7
  return (found.find((d) => d.day === weekday) ?? found[0])?.plate ?? 'steel'
}

/** Each trained date with the colour of the workout that most of its sets belong to. */
export function plates(log: LiftLog, plan: PlannedDay[]) {
  const counts = new Map<string, Map<string, number>>()
  for (const s of log.sets) {
    const day = counts.get(s.day) ?? new Map<string, number>()
    const plate = plateOf(s, plan)
    counts.set(s.day, day.set(plate, (day.get(plate) ?? 0) + 1))
  }
  return new Map([...counts].map(([day, all]) => [day, [...all].sort((a, b) => b[1] - a[1])[0][0]]))
}

export function onDate(log: LiftLog, day: string) {
  const found = new Map<string, LiftSet[]>()
  for (const s of log.sets) if (s.day === day) found.set(s.exercise, [...(found.get(s.exercise) ?? []), s])
  return [...found].map(([exercise, sets]) => ({ exercise, sets }))
}

/** Exercises where the heaviest set of this date beats every date before it. */
export function newBests(log: LiftLog, day: string) {
  const heaviest = (sets: LiftSet[]) => Math.max(...sets.map((s) => s.weight))
  return new Set(
    onDate(log, day)
      .filter(({ exercise, sets }) => {
        const before = log.sets.filter((s) => s.exercise === exercise && s.day < day)
        return before.length > 0 && heaviest(sets) > heaviest(before)
      })
      .map((e) => e.exercise),
  )
}

/** The date a number of days later, or earlier. */
export function shiftDate(day: string, by: number) {
  const date = dateOf(day)
  date.setDate(date.getDate() + by)
  return dayKey(date)
}
