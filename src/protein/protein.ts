export interface Entry {
  id: string
  /** Local date, for example 2026-01-05. */
  day: string
  name: string
  grams: number
}

export interface Food {
  name: string
  grams: number
  portion?: string
}

export interface Log {
  goal: number | null
  weight: number | null
  entries: Entry[]
  /** Your own foods, the newest first. */
  foods: Food[]
  /** The formula the goal was made with. Logs without it used 1.8 g per kg. */
  rule: 2
}

export const empty: Log = { goal: null, weight: null, entries: [], foods: [], rule: 2 }

/** Rounded, typical values. Labels and portions differ. */
export const foods: Food[] = [
  { name: 'Whey protein', portion: '1 scoop, 30 g', grams: 24 },
  { name: 'Eggs', portion: '2 large', grams: 12 },
  { name: 'Chicken', portion: '100 g cooked breast', grams: 31 },
  { name: 'Fish', portion: '100 g cooked', grams: 22 },
  { name: 'Paneer', portion: '100 g', grams: 18 },
  { name: 'Greek yogurt', portion: '170 g', grams: 17 },
  { name: 'Dal', portion: '1 bowl, 200 g cooked', grams: 14 },
  { name: 'Chickpeas', portion: '1 cup cooked', grams: 14 },
  { name: 'Soya chunks', portion: '30 g dry', grams: 15 },
  { name: 'Tofu', portion: '100 g firm', grams: 14 },
  { name: 'Milk', portion: '250 ml', grams: 8 },
  { name: 'Peanuts', portion: '30 g', grams: 7 },
]

/** Upper part of the usual 1.6 to 2.2 g range, because the aim is to lose fat and keep muscle. */
export const GRAMS_PER_KG = 2

const roundTo5 = (grams: number) => Math.round(grams / 5) * 5
export const goalFor = (kg: number) => roundTo5(kg * GRAMS_PER_KG)

export function dayKey(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** Noon, so that a change of the clock cannot move it to another day. */
export function dateOf(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function lastDays(day: string, count = 7) {
  return Array.from({ length: count }, (_, i) => {
    const date = dateOf(day)
    date.setDate(date.getDate() - (count - 1 - i))
    return dayKey(date)
  })
}

export const add = (log: Log, entry: Entry): Log => ({ ...log, entries: [...log.entries, entry] })
export const remove = (log: Log, id: string): Log => ({ ...log, entries: log.entries.filter((e) => e.id !== id) })
export const onDay = (log: Log, day: string) => log.entries.filter((e) => e.day === day)
export const total = (log: Log, day: string) => onDay(log, day).reduce((sum, e) => sum + e.grams, 0)

export const sameFood = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Keeps a food for next time. One with the same name gets the new amount. */
export function keepFood(log: Log, food: Food): Log {
  const old = log.foods.find((f) => sameFood(f.name, food.name))
  if (!old) return { ...log, foods: [food, ...log.foods] }
  return { ...log, foods: log.foods.map((f) => (f === old ? { ...(old.portion && { portion: old.portion }), ...food } : f)) }
}

export const changeFood = (log: Log, name: string, food: Food): Log => ({
  ...log,
  foods: log.foods.filter((f) => f.name === name || !sameFood(f.name, food.name)).map((f) => (f.name === name ? food : f)),
})

export const dropFood = (log: Log, name: string): Log => ({ ...log, foods: log.foods.filter((f) => f.name !== name) })

/** Foods typed in before there was a list of your own. */
export function recentFoods(log: Log, known: string[], most = 6): Food[] {
  const found = new Map<string, Food>()
  for (const { name, grams } of [...log.entries].reverse()) {
    if (name && !known.includes(name) && !found.has(name)) found.set(name, { name, grams })
  }
  return [...found.values()].slice(0, most)
}

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

export function parse(text: string | null): Log {
  try {
    const saved = JSON.parse(text ?? '') as Partial<Log> | null
    const entries = Array.isArray(saved?.entries) ? saved.entries : []
    const weight = positive(saved?.weight) ? saved.weight : null
    let goal = positive(saved?.goal) ? saved.goal : null
    if (weight && saved?.rule !== 2 && goal === roundTo5(weight * 1.8)) goal = goalFor(weight)
    const good = entries.filter((e) => typeof e?.id === 'string' && typeof e.day === 'string' && typeof e.name === 'string' && positive(e.grams))
    const own = Array.isArray(saved?.foods)
      ? saved.foods.filter((f) => typeof f?.name === 'string' && f.name.trim() !== '' && positive(f.grams) && (f.portion === undefined || typeof f.portion === 'string'))
      : recentFoods({ ...empty, entries: good }, [...foods.map((f) => f.name), 'Chicken breast']) // Chicken had this name before.
    return { goal, weight, rule: 2, entries: good, foods: own }
  } catch {
    return empty
  }
}
