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

export interface Day {
  /** 1 is Monday, 7 is Sunday. */
  day: number
  title: string
  plate: string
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

export const week: Day[] = plan
export const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const texts = guides as Record<string, { setup: string[]; cues: string[] }>
const byId = new Map<string, Exercise>(catalog.map((e) => [e.id, { ...e, ...texts[e.id] }]))

export const exercise = (id: string) => byId.get(id)
export const workout = (day: number) => week.find((d) => d.day === day)

/** 1 is Monday, 7 is Sunday. */
export const today = () => new Date().getDay() || 7

/** The next training day after `day`, going round the week. */
export function nextWorkout(day: number) {
  for (let i = 1; i <= 7; i++) {
    const found = workout(((day - 1 + i) % 7) + 1)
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
