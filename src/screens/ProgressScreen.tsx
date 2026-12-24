import { useState } from 'react'
import { monthDays, newBests, onDate, plates } from '../calendar/calendar'
import { TabBar } from '../components/TabBar'
import { dayNames, exercise, week } from '../data'
import { describeSets } from '../lifts/lifts'
import { liftStore } from '../lifts/store'
import { dateOf, dayKey, total } from '../protein/protein'
import { proteinStore } from '../protein/store'

const long = (day: string) => dateOf(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const targets = week.flatMap((d) => d.weeks.flatMap((w) => w.exercises))
/** An exercise that has left the plan still has its id. */
const nameOf = (id: string) => exercise(id)?.name ?? id.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())

export function ProgressScreen() {
  const log = liftStore.useValue()
  const protein = proteinStore.useValue()
  const today = dayKey()
  const [picked, setPicked] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))

  const [year, number] = month.split('-').map(Number)
  const colours = plates(log)
  const trained = [...colours.keys()].filter((d) => d.startsWith(month)).length
  const sets = log.sets.filter((s) => s.day.startsWith(month)).length
  const move = (by: number) => {
    const next = dayKey(new Date(year, number - 1 + by, 1)).slice(0, 7)
    setMonth(next)
    setPicked(next === today.slice(0, 7) ? today : `${next}-01`)
  }
  const did = onDate(log, picked)
  const bests = newBests(log, picked)
  const grams = total(protein, picked)

  return (
    <div className="progress tabbed">
      <header className="month">
        <h1>{dateOf(`${month}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h1>
        <button aria-label="Previous month" onClick={() => move(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button aria-label="Next month" disabled={month >= today.slice(0, 7)} onClick={() => move(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </header>
      <p>{trained ? `${plural(trained, 'workout')}, ${plural(sets, 'set')}` : 'No workouts logged this month.'}</p>

      <div className="dates">
        {dayNames.map((name) => <span key={name} aria-hidden="true">{name.slice(0, 3)}</span>)}
        {monthDays(year, number).map((day, i) =>
          day ? (
            <button
              key={day}
              data-plate={colours.get(day)}
              className={day === today ? 'now' : undefined}
              disabled={day > today}
              aria-pressed={day === picked}
              aria-label={`${long(day)}${colours.has(day) ? ', trained' : ''}`}
              onClick={() => setPicked(day)}
            >
              {Number(day.slice(8))}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>

      <section className="did" aria-live="polite">
        <h2>{long(picked)}</h2>
        {did.length === 0 && <p>Nothing logged on this date.</p>}
        <ul>
          {did.map((e) => (
            <li key={e.exercise}>
              <b>{nameOf(e.exercise)}</b>
              {bests.has(e.exercise) && <em>New best</em>}
              <span>{describeSets(e.sets, targets.find((t) => t.id === e.exercise)?.unit ?? 'reps')}</span>
            </li>
          ))}
          {grams > 0 && (
            <li>
              <b>Protein</b>
              {protein.goal && grams >= protein.goal && <em>Goal reached</em>}
              <span>{grams} g{protein.goal ? ` of ${protein.goal} g` : ''}</span>
            </li>
          )}
        </ul>
      </section>
      <TabBar at="progress" />
    </div>
  )
}
