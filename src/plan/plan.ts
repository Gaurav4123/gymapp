import { type Exercise, exercise } from '../data'
import start from '../data/plan.json'
import { dateOf } from '../protein/protein'

export interface Target {
  id: string
  sets: number
  min: number
  max: number
  /** Seconds between sets. */
  rest: number
  /** What is counted: reps, sec or min. */
  unit: string
}

export interface PlannedDay {
  /** 1 is Monday, 7 is Sunday. */
  day: number
  title: string
  plate: string
  /** One version, or two that take turns every week. */
  weeks: { focus?: string; exercises: Target[] }[]
}

/** The workout of one date. */
export interface Workout {
  date: string
  day: number
  title: string
  plate: string
  /** Which of the versions this is. */
  turn: number
  versions: number
  focus?: string
  exercises: Target[]
}

export const defaultPlan: PlannedDay[] = start

export const weekday = (date: string) => dateOf(date).getDay() || 7

/** 0 or 1, changing every Monday. The week of 21 December 2026 is 0. */
export function turnOf(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  const days = (Date.UTC(y, m - 1, d) - Date.UTC(2026, 11, 21)) / 86_400_000
  return Math.abs(Math.floor(days / 7) % 2)
}

export function workoutOn(plan: PlannedDay[], date: string): Workout | undefined {
  const found = plan.find((d) => d.day === weekday(date))
  if (!found) return
  const turn = turnOf(date) % found.weeks.length
  const { day, title, plate, weeks } = found
  return { date, day, title, plate, turn, versions: weeks.length, ...weeks[turn] }
}

const atTheEnd = (t: Target) => t.unit === 'min' || ['Core', 'Obliques'].includes(exercise(t.id)?.muscles[0].name ?? '')

/** The place where the abs and cardio at the end begin. */
export function finisherStart(exercises: Target[]) {
  let at = exercises.length
  while (at > 0 && atTheEnd(exercises[at - 1])) at--
  return at
}

export const ranges: Record<string, { min: number; max: number }> = { reps: { min: 8, max: 12 }, sec: { min: 30, max: 45 }, min: { min: 10, max: 20 } }

/** Sets and reps for an exercise that somebody adds. They can be changed. */
export function newTarget(id: string): Target {
  const cardio = /treadmill|stairmaster|stair-climb|elliptical|rowing-|ski-erg|swim|bike|cycling|jump-rope|jogging/.test(id)
  const hold = /plank(?!-lateral)|hold|hang$|carry|stretch|wall-sit|isometric/.test(id)
  const unit = cardio ? 'min' : hold ? 'sec' : 'reps'
  return { id, sets: cardio ? 1 : 3, ...ranges[unit], rest: cardio ? 0 : 75, unit }
}

type Edit = (exercises: Target[]) => Target[]
const edit = (plan: PlannedDay[], day: number, turn: number, change: Edit): PlannedDay[] =>
  plan.map((d) => (d.day === day ? { ...d, weeks: d.weeks.map((w, i) => (i === turn ? { ...w, exercises: change(w.exercises) } : w)) } : d))

export const swapExercise = (plan: PlannedDay[], day: number, turn: number, from: string, to: string) =>
  edit(plan, day, turn, (all) =>
    all.some((t) => t.id === to)
      ? all
      : all.map((t) => {
          if (t.id !== from) return t
          const fresh = newTarget(to)
          return fresh.unit === t.unit ? { ...t, id: to } : fresh
        }),
  )

/** Lifts go before the abs and cardio, which stay at the end. */
export const addExercise = (plan: PlannedDay[], day: number, turn: number, id: string) =>
  edit(plan, day, turn, (all) => {
    if (all.some((t) => t.id === id)) return all
    const fresh = newTarget(id)
    const at = atTheEnd(fresh) ? all.length : finisherStart(all)
    // In a workout of only abs and cardio there are no lifts to go after.
    return all.toSpliced(at, 0, fresh)
  })

export const removeExercise = (plan: PlannedDay[], day: number, turn: number, id: string) => edit(plan, day, turn, (all) => all.filter((t) => t.id !== id))

export const moveExercise = (plan: PlannedDay[], day: number, turn: number, id: string, by: number) =>
  edit(plan, day, turn, (all) => {
    const from = all.findIndex((t) => t.id === id)
    const to = from + by
    return from < 0 || to < 0 || to >= all.length ? all : all.toSpliced(from, 1).toSpliced(to, 0, all[from])
  })

const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

export const changeTarget = (plan: PlannedDay[], day: number, turn: number, id: string, patch: Partial<Omit<Target, 'id'>>) =>
  edit(plan, day, turn, (all) =>
    all.map((t) => {
      if (t.id !== id) return t
      const next = { ...t, ...patch }
      next.sets = between(next.sets, 1, 10)
      next.rest = between(next.rest, 0, 600)
      next.min = between(next.min, 1, 600)
      next.max = between(next.max, 1, 600)
      if (next.min > next.max) {
        if (patch.max !== undefined && patch.min === undefined) next.min = next.max
        else next.max = next.min
      }
      return next
    }),
  )

const back = ['Lats', 'Upper Back', 'Lower Back', 'Traps']
const shoulders = ['Front Delts', 'Side Delts', 'Rear Delts', 'Traps']
const legs = ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Adductors', 'Abductors', 'Tibialis']
const abs = ['Core', 'Obliques']
/** Words in the name of a day, and the main muscles that belong to them. */
const topics: [RegExp, string[]][] = [
  [/\bback\b/i, back],
  [/\bbiceps?\b/i, ['Biceps']],
  [/\bchest\b/i, ['Chest']],
  [/\btriceps?\b/i, ['Triceps']],
  [/\b(shoulders?|delts?)\b/i, shoulders],
  [/\bforearms?\b/i, ['Forearms']],
  [/\barms?\b/i, ['Biceps', 'Triceps', 'Forearms']],
  [/\b(legs?|lower body)\b/i, legs],
  [/\bglutes?\b/i, ['Glutes']],
  [/\b(abs?|core|obliques?)\b/i, abs],
  [/\bpull\b/i, [...back, 'Rear Delts', 'Biceps', 'Forearms']],
  [/\bpush\b/i, ['Chest', 'Front Delts', 'Side Delts', 'Triceps']],
  [/\bupper body\b/i, [...back, ...shoulders, 'Chest', 'Biceps', 'Triceps', 'Forearms']],
  [/\bcardio\b/i, []],
]

/** Tells which exercises suit a day: by its name, or else by its lifts. Undefined when neither says anything. */
export function suitsDay({ title, weeks }: PlannedDay): ((e: Exercise) => boolean) | undefined {
  const named = topics.filter(([word]) => word.test(title))
  const lifts = weeks.flatMap((w) => w.exercises.slice(0, finisherStart(w.exercises)))
  if (/\bfull body\b/i.test(title) || (!named.length && !lifts.length)) return
  const wanted = new Set(named.length ? named.flatMap(([, muscles]) => muscles) : lifts.map((t) => exercise(t.id)!.muscles[0].name))
  const cardio = /\bcardio\b/i.test(title)
  return (e) => (newTarget(e.id).unit === 'min' ? cardio : wanted.has(e.muscles[0].name))
}

const plateNames = ['blue', 'red', 'green', 'yellow', 'ink']

export function addDay(plan: PlannedDay[], day: number, title: string): PlannedDay[] {
  if (plan.some((d) => d.day === day)) return plan
  const plate = plateNames.find((p) => !plan.some((d) => d.plate === p)) ?? 'steel'
  return [...plan, { day, title, plate, weeks: [{ exercises: [] }] }].sort((a, b) => a.day - b.day)
}

export const removeDay = (plan: PlannedDay[], day: number) => plan.filter((d) => d.day !== day)
export const renameDay = (plan: PlannedDay[], day: number, title: string) => plan.map((d) => (d.day === day ? { ...d, title } : d))

export function amount(t: Target) {
  const range = t.min === t.max ? `${t.min}` : `${t.min}–${t.max}`
  if (t.unit === 'min') return `${range} min`
  return `${t.sets} × ${range}${t.unit === 'sec' ? ' sec' : ''}`
}

export function restText(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m ? `${m}:${String(s).padStart(2, '0')} min` : `${s} sec`
}

const isTarget = (t: Target | null) =>
  typeof t?.id === 'string' && Boolean(exercise(t.id)) && t.unit in ranges && [t.sets, t.min, t.max].every((n) => Number.isInteger(n) && n > 0) && Number.isInteger(t.rest) && t.rest >= 0

/** A plan that somebody made, or null for the starting plan. */
export function parsePlan(text: string | null): PlannedDay[] | null {
  try {
    const saved = JSON.parse(text ?? '') as PlannedDay[] | null
    if (!Array.isArray(saved)) return null
    const good = saved.every(
      (d) =>
        Number.isInteger(d?.day) && d.day >= 1 && d.day <= 7 && typeof d.title === 'string' && typeof d.plate === 'string' &&
        Array.isArray(d.weeks) && d.weeks.length > 0 && d.weeks.every((w) => Array.isArray(w?.exercises)),
    )
    if (!good || new Set(saved.map((d) => d.day)).size !== saved.length) return null
    return saved.map((d) => ({ ...d, weeks: d.weeks.map((w) => ({ ...w, exercises: w.exercises.filter(isTarget) })) }))
  } catch {
    return null
  }
}
