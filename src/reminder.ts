import { shiftDate } from './calendar/calendar'
import { weekday } from './plan/plan'

/** The dates of the last backup, and of the last "Not now". */
export interface Reminder {
  saved: string | null
  skipped: string | null
}

/** At the weekend, until there is a backup from this weekend or it was put off. */
export function due(today: string, { saved, skipped }: Reminder, hasData: boolean) {
  const day = weekday(today)
  if (day < 6 || !hasData) return false
  const saturday = shiftDate(today, 6 - day)
  return ![saved, skipped].some((d) => d && d >= saturday)
}

const date = (d: unknown) => (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) ? d : null)

export function parse(text: string | null): Reminder {
  try {
    const kept = JSON.parse(text ?? '') as Partial<Reminder> | null
    return { saved: date(kept?.saved), skipped: date(kept?.skipped) }
  } catch {
    return { saved: null, skipped: null }
  }
}

