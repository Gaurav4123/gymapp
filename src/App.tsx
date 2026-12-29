import { useEffect, useState } from 'react'
import { keepOffline } from './offline'
import { workoutOn } from './plan/plan'
import { usePlan } from './plan/store'
import { dayKey } from './protein/protein'
import { DayScreen } from './screens/DayScreen'
import { EditScreen } from './screens/EditScreen'
import { ExerciseScreen } from './screens/ExerciseScreen'
import { PickScreen } from './screens/PickScreen'
import { ProgressScreen } from './screens/ProgressScreen'
import { ProteinScreen } from './screens/ProteinScreen'
import { StrengthScreen } from './screens/StrengthScreen'

/**
 * Addresses:
 *   #/2026-12-25                      the workout of a date
 *   #/2026-12-25/barbell-squat        one exercise
 *   #/2026-12-25/swap/barbell-squat   another exercise in its place
 *   #/2026-12-25/edit                 change the workout, also /edit/<exercise> and /add
 *   #/2026-12-25/add/barbell-squat    a look at an exercise before it is added, also after /swap/… and /edit/…
 *   #/progress/2026-12-25, #/progress/strength, #/protein
 */
function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const change = () => setHash(location.hash)
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  return hash.replace(/^#\/?/, '').split('/')
}

/** The app can stay open overnight, so look at the date again when it comes back. */
function useToday() {
  const [day, setDay] = useState(() => dayKey())
  useEffect(() => {
    const check = () => setDay(dayKey())
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  return day
}

/** Where the exercise was opened: the calendar, or else the workout itself. */
let calendar = ''

const isDate = (text?: string) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(text ?? '')

export function App() {
  const [page, second, third, fourth] = useRoute()
  const today = useToday()
  const plan = usePlan()
  const progress = page === 'progress'
  const date = isDate(page) ? page : today
  const strength = progress && second === 'strength'
  // The list of exercises keeps its own place while you look at one of them.
  const place = progress ? `${page}/${strength}` : `${page}/${second}/${second === 'add' ? '' : third}`

  useEffect(() => {
    // Braces matter: newer browsers return a promise here, and React would call it as a clean-up and crash.
    scrollTo(0, 0)
  }, [place])
  useEffect(() => void keepOffline(plan.flatMap((d) => d.weeks.flatMap((w) => w.exercises.map((e) => e.id)))), [plan])

  if (page === 'protein') return <ProteinScreen />
  if (strength) return <StrengthScreen />
  if (progress) calendar = `#/progress/${isDate(second) ? second : today}`
  if (progress) return <ProgressScreen picked={isDate(second) ? second : today} today={today} />

  const workout = workoutOn(plan, date)
  const has = (id?: string) => workout?.exercises.some((e) => e.id === id)
  if (second === 'edit' && !third) return <EditScreen key={date} date={date} />
  if (workout && second === 'add') return <PickScreen workout={workout} preview={third} after="plan" />
  if (workout && second === 'edit' && has(third)) return <PickScreen workout={workout} swap={third} preview={fourth} after="plan" />
  if (workout && second === 'swap' && has(third)) return <PickScreen workout={workout} swap={third} preview={fourth} after="exercise" />
  if (workout && has(second)) return <ExerciseScreen key={`${date}/${second}`} plan={workout} at={workout.exercises.findIndex((e) => e.id === second)} back={calendar || `#/${date}`} />
  calendar = ''
  return <DayScreen date={date} today={today} />
}
