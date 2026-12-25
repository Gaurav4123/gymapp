import { useState } from 'react'
import { exercise, library, muscles } from '../data'
import { addExercise, suitsDay, swapExercise, type Workout } from '../plan/plan'
import { planStore, usePlan } from '../plan/store'

/** Choose from all exercises, to add one or to put one in place of `swap`. */
export function PickScreen({ workout, swap, after }: { workout: Workout; swap?: string; after: 'plan' | 'exercise' }) {
  const plan = usePlan()
  const old = swap ? exercise(swap) : undefined
  const [words, setWords] = useState('')
  const suits = suitsDay(plan.find((d) => d.day === workout.day)!)
  // A muscle, 'day' for what suits this day, or '' for everything.
  const start = old?.muscles[0].name ?? (suits ? 'day' : '')
  const [muscle, setMuscle] = useState(start)
  const [count, setCount] = useState(40)
  const used = new Set(workout.exercises.map((t) => t.id))
  const wanted = words.toLowerCase().split(/[\s-]+/)
  const fits = (name: string) => {
    const spaced = name.toLowerCase().replaceAll('-', ' ')
    const joined = spaced.replaceAll(' ', '')
    return wanted.every((w) => spaced.includes(w) || joined.includes(w))
  }
  const named = library.filter((e) => !used.has(e.id) && fits(e.name))
  const found = named.filter((e) => !muscle || (muscle === 'day' ? suits?.(e) : e.muscles[0].name === muscle))
  const { date, day, turn } = workout

  const show = (next: string) => {
    setMuscle(next)
    setCount(40)
  }
  const pick = (id: string) => {
    planStore.set(swap ? swapExercise(plan, day, turn, swap, id) : addExercise(plan, day, turn, id))
    location.replace(after === 'exercise' ? `#/${date}/${id}` : `#/${date}/edit`)
  }

  return (
    <div className="picker">
      <header className="head">
        <a href={after === 'exercise' ? `#/${date}/${swap}` : `#/${date}/edit`} aria-label="Back">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </a>
        <h1>{old ? `Swap ${old.name}` : 'Add an exercise'}</h1>
      </header>
      <div className="find">
        <label>Search<input type="search" value={words} placeholder="dumbbell press" autoComplete="off" onChange={(e) => {
          setWords(e.target.value)
          setCount(40)
        }} /></label>
        <label>Muscle
          <select value={muscle} onChange={(e) => show(e.target.value)}>
            {suits && <option value="day">For this day</option>}
            <option value="">All</option>
            {muscles.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      <div className="found">
        <p role="status">{found.length === 1 ? '1 exercise' : `${found.length} exercises`}{named.length === 0 && '. Try fewer words.'}</p>
        {found.length < named.length ? (
          <button className="link" onClick={() => show('')}>Show all {named.length}</button>
        ) : (
          !muscle && start && <button className="link" onClick={() => show(start)}>{start === 'day' ? 'Only for this day' : `Only ${start}`}</button>
        )}
      </div>
      <ul className="rows">
        {found.slice(0, count).map((e) => (
          <li key={e.id}>
            <button onClick={() => pick(e.id)}>
              <img src={`./posters/${e.id}.webp`} alt="" width="56" height="56" loading="lazy" />
              <span className="text">
                <b>{e.name}</b>
                <span>{e.muscles.slice(0, 2).map((m) => m.name).join(', ')}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {found.length > count && <div className="more"><button className="link" onClick={() => setCount(count + 80)}>Show more</button></div>}
    </div>
  )
}
