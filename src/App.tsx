import { useEffect, useState } from 'react'
import { exercise, today, workout, workoutWith } from './data'
import { useTurn } from './focus'
import { DayScreen } from './screens/DayScreen'
import { ExerciseScreen } from './screens/ExerciseScreen'
import { ProgressScreen } from './screens/ProgressScreen'
import { ProteinScreen } from './screens/ProteinScreen'

/** Addresses: #/day/1, #/day/1/lat-pulldown, #/progress and #/protein */
function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const change = () => setHash(location.hash)
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  const [page, day, id] = hash.replace(/^#\//, '').split('/')
  return { page, day: Number(day), id }
}

/** The app can stay open overnight, so look at the date again when it comes back. */
function useToday() {
  const [day, setDay] = useState(today)
  useEffect(() => {
    const check = () => setDay(today())
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  return day
}

export function App() {
  const route = useRoute()
  const now = useToday()
  const day = route.day >= 1 && route.day <= 7 ? route.day : now
  const turn = useTurn()
  const plan = workoutWith(day, route.id, turn) ?? workout(day, turn)
  const at = plan?.exercises.findIndex((e) => e.id === route.id) ?? -1

  useEffect(() => {
    // Braces matter: newer browsers return a promise here, and React would call it as a clean-up and crash.
    scrollTo(0, 0)
  }, [route.page, day, route.id])

  if (route.page === 'protein') return <ProteinScreen />
  if (route.page === 'progress') return <ProgressScreen />

  if (plan && at >= 0 && exercise(route.id)) return <ExerciseScreen key={route.id} plan={plan} at={at} />
  return <DayScreen day={day} now={now} plan={plan} />
}
