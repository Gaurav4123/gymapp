export interface LiftSet {
  id: string
  /** Local date, for example 2026-01-05. */
  day: string
  exercise: string
  /** In kg. 0 is body weight only. */
  weight: number
  /** Reps, seconds or minutes, as the exercise is counted. */
  reps: number
}

export interface LiftLog {
  /** In the order they were done. */
  sets: LiftSet[]
}

export interface Session {
  day: string
  sets: LiftSet[]
  reps: number
  volume: number
}

export const empty: LiftLog = { sets: [] }

const loaded = /barbell|dumbbell|cable|machine|kettlebell|lever|smith|ez-bar|trap-bar|landmine|hammer-strength|pulldown|bayesian|leg-press|leg-curl|leg-extension|preacher|plate|sled|weighted|t-bar/
/** Without extra weight the others still count. */
export const needsWeight = (exercise: string) => loaded.test(exercise) && !/assisted|russian-twist|straight-leg|stability|slider|towel|body-?weight/.test(exercise)

/** The weight is for each hand, unless the exercise uses one dumbbell. */
export const perDumbbell = (exercise: string) => exercise.includes('dumbbell') && !/suitcase|russian|goblet|side-bend|pullover|overhead-tricep|sumo|situp|crunch|windmill/.test(exercise)

export const setsOn = (log: LiftLog, exercise: string, day: string) => log.sets.filter((s) => s.exercise === exercise && s.day === day)

/** The sets of one exercise by date, newest first. */
export function sessions(log: LiftLog, exercise: string): Session[] {
  const days = new Map<string, LiftSet[]>()
  for (const s of log.sets) {
    if (s.exercise !== exercise) continue
    const found = days.get(s.day)
    if (found) found.push(s)
    else days.set(s.day, [s])
  }
  return [...days]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, sets]) => ({
      day,
      sets,
      reps: sets.reduce((sum, s) => sum + s.reps, 0),
      volume: sets.reduce((sum, s) => sum + s.reps * s.weight, 0),
    }))
}

/** What to fill in for the next set: the set before it, or the first set of last time. */
export function suggest(log: LiftLog, exercise: string, day: string, target: { min: number }) {
  const from = setsOn(log, exercise, day).at(-1) ?? sessions(log, exercise)[0]?.sets[0]
  return from ? { weight: from.weight, reps: from.reps } : { weight: 0, reps: target.min }
}

/** For example "20 kg × 10, 10 and 22.5 kg × 8". */
export function describeSets(sets: LiftSet[], unit: string) {
  const after = unit === 'reps' ? '' : ` ${unit}`
  if (sets.every((s) => s.weight === 0)) return `${sets.map((s) => s.reps).join(', ')} ${unit}`
  const groups: { weight: number; reps: number[] }[] = []
  for (const s of sets) {
    const last = groups.at(-1)
    if (last?.weight === s.weight) last.reps.push(s.reps)
    else groups.push({ weight: s.weight, reps: [s.reps] })
  }
  return groups.map((g) => `${g.weight ? `${g.weight} kg` : 'no weight'} × ${g.reps.join(', ')}${after}`).join(' and ')
}

export function merge(mine: LiftLog, backup: LiftLog): LiftLog {
  const have = new Set(mine.sets.map((s) => s.id))
  return { sets: [...backup.sets.filter((s) => !have.has(s.id)), ...mine.sets] }
}

const isSet = (s: LiftSet | null) =>
  typeof s?.id === 'string' &&
  typeof s.exercise === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(s.day) &&
  Number.isFinite(s.weight) && s.weight >= 0 &&
  Number.isFinite(s.reps) && s.reps > 0

export function parse(text: string | null): LiftLog {
  try {
    const saved = JSON.parse(text ?? '') as Partial<LiftLog> | null
    return { sets: Array.isArray(saved?.sets) ? saved.sets.filter(isSet) : [] }
  } catch {
    return empty
  }
}
