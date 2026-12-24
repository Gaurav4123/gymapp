import catalog from './catalog.json'
import guides from './guides.json'
import plan from './plan.json'

export interface Target {
  id: string
  sets: number
  min: number
  max: number
  /** Seconds between sets. */
  rest: number
  unit: string
  /** Abs or cardio at the end of a workout. */
  finisher?: boolean
}

interface PlannedDay {
  /** 1 is Monday, 7 is Sunday. */
  day: number
  title: string
  plate: string
  /** One version, or two that take turns every week. */
  weeks: { focus?: string; exercises: Target[] }[]
}

/** A day as it is in one of the weeks. */
export interface Day extends PlannedDay {
  turn: number
  exercises: Target[]
}

export interface Exercise {
  id: string
  name: string
  muscles: { name: string; share: number }[]
  mistakes: { id: string; label: string; region: string }[]
  frames: number
  fps: number
  setup: string[]
  cues: string[]
}

export const week: PlannedDay[] = plan
export const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const texts = guides as Record<string, { setup: string[]; cues: string[] }>
const byId = new Map<string, Exercise>(catalog.map((e) => [e.id, { ...e, ...texts[e.id] }]))

export const exercise = (id: string) => byId.get(id)

export function workout(day: number, turn: number): Day | undefined {
  const found = week.find((d) => d.day === day)
  if (!found) return
  const at = turn % found.weeks.length
  return { ...found, turn: at, exercises: found.weeks[at].exercises }
}

/** The workout with this exercise in it. It may belong to the other week. */
export const workoutWith = (day: number, id: string, turn: number) =>
  [turn, 1 - turn].map((t) => workout(day, t)).find((d) => d?.exercises.some((e) => e.id === id))

/** 0 or 1, changing every Monday. `shift` turns the order around. */
export function focusWeek(date: Date, shift: number) {
  const days = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 11, 28)) / 86_400_000
  return Math.abs((Math.floor(days / 7) + shift) % 2)
}

/** 1 is Monday, 7 is Sunday. */
export const today = () => new Date().getDay() || 7

/** The next training day after `day`, going round the week. */
export function nextWorkout(day: number): PlannedDay {
  for (let i = 1; i <= 7; i++) {
    const found = week.find((d) => d.day === ((day - 1 + i) % 7) + 1)
    if (found) return found
  }
  return week[0]
}

export function amount(t: Target) {
  const range = `${t.min}–${t.max}`
  if (t.unit === 'min') return `${range} min`
  return `${t.sets} × ${range}${t.unit === 'sec' ? ' sec' : ''}`
}

export function restText(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m ? `${m}:${String(s).padStart(2, '0')} min` : `${s} sec`
}
