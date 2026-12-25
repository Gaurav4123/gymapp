import { useState } from 'react'
import { monthDays, newBests, onDate, plates } from '../calendar/calendar'
import { Lifts } from '../components/Lifts'
import { TabBar } from '../components/TabBar'
import { ProgressTabs } from '../components/ProgressTabs'
import { dayNames } from '../data'
import { longDate } from '../dates'
import { describeSets } from '../lifts/lifts'
import { liftStore } from '../lifts/store'
import { nameOf } from '../names'
import { newTarget, workoutOn } from '../plan/plan'
import { usePlan } from '../plan/store'
import { dateOf, dayKey, total } from '../protein/protein'
import { proteinStore } from '../protein/store'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function ProgressScreen({ picked, today }: { picked: string; today: string }) {
  const log = liftStore.useValue()
  const protein = proteinStore.useValue()
  const plan = usePlan()
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(picked.slice(0, 7))

  const [year, number] = month.split('-').map(Number)
  const colours = plates(log, plan)
  const trained = [...colours.keys()].filter((d) => d.startsWith(month)).length
  const sets = log.sets.filter((s) => s.day.startsWith(month)).length
  // Replacing keeps the back button useful: it does not walk through every date.
  const pick = (day: string) => {
    setOpen(false)
    setMonth(day.slice(0, 7))
    location.replace(`#/progress/${day}`)
  }
  const move = (by: number) => setMonth(dayKey(new Date(year, number - 1 + by, 1)).slice(0, 7))
  const did = onDate(log, picked)
  const bests = newBests(log, picked)
  const grams = total(protein, picked)
  const workout = workoutOn(plan, picked)
  const units = new Map(plan.flatMap((d) => d.weeks.flatMap((w) => w.exercises.map((t) => [t.id, t.unit] as const))))
  const past = picked < today
  const showPlan = !past || did.length === 0

  return (
    <div className="progress tabbed">
      <ProgressTabs at="calendar" />
      <h1>
        <button className="choose" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16v13H4zM4 11h16M8.5 4v4M15.5 4v4" /></svg>
          <span>{picked === today && 'Today, '}{longDate(picked)}</span>
          <svg className="turn" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>
        </button>
      </h1>
      {open && <div className="calendar">
      <header className="month">
        <h2>{dateOf(`${month}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
        <button aria-label="Previous month" onClick={() => move(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button aria-label="Next month" onClick={() => move(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </header>
      <p>{trained ? `${plural(trained, 'workout')}, ${plural(sets, 'set')}` : month > today.slice(0, 7) ? 'Tap a date to see its workout.' : 'No workouts logged this month.'}</p>

      <div className="dates">
        {dayNames.map((name) => <span key={name} aria-hidden="true">{name.slice(0, 3)}</span>)}
        {monthDays(year, number).map((day, i) => {
          if (!day) return <span key={i} />
          const done = colours.get(day)
          const planned = day >= today ? workoutOn(plan, day) : undefined
          return (
            <button
              key={day}
              data-plate={done ?? planned?.plate}
              data-trained={done && ''}
              data-planned={!done && planned ? '' : undefined}
              className={day === today ? 'now' : undefined}
              aria-pressed={day === picked}
              aria-label={`${longDate(day)}${done ? ', trained' : planned ? `, ${planned.title}` : ''}`}
              onClick={() => pick(day)}
            >
              {Number(day.slice(8))}
            </button>
          )
        })}
      </div>
      </div>}

      <section className="did" aria-live="polite">
        {past && did.length === 0 && <p>Nothing logged on this date.</p>}
        {!past && !workout && <p>Rest day.</p>}
        <ul>
          {did.map((e) => (
            <li key={e.exercise}>
              <b>{nameOf(e.exercise)}</b>
              {bests.has(e.exercise) && <em>New best</em>}
              <span>{describeSets(e.sets, units.get(e.exercise) ?? newTarget(e.exercise).unit)}</span>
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
      {workout && showPlan && (
        <section className="planned">
          <h2>{workout.title}</h2>
          <p>{workout.focus ? `${workout.focus} week. ` : ''}{past ? 'This was planned.' : 'Tap an exercise to open it.'}</p>
          <Lifts workout={workout} />
        </section>
      )}
      <TabBar at="progress" />
    </div>
  )
}
