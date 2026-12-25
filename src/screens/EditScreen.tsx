import { type FormEvent, useState } from 'react'
import { dayNames, exercise } from '../data'
import { addDay, amount, changeTarget, defaultPlan, moveExercise, type PlannedDay, ranges, removeDay, removeExercise, renameDay, restText, type Target, weekday, workoutOn } from '../plan/plan'
import { planStore, usePlan } from '../plan/store'

const units: [string, string][] = [['reps', 'Reps'], ['sec', 'Seconds'], ['min', 'Minutes']]

/** Change the workout of a weekday. */
export function EditScreen({ date }: { date: string }) {
  const plan = usePlan()
  const custom = planStore.useValue() !== null
  const workout = workoutOn(plan, date)
  const day = weekday(date)
  const [title, setTitle] = useState(workout?.title ?? '')
  const [undo, setUndo] = useState<{ plan: PlannedDay[] | null; title: string; text: string } | null>(null)

  const apply = (next: PlannedDay[] | null, text: string) => {
    setUndo({ plan: planStore.get(), title, text })
    planStore.set(next)
  }
  const add = (event: FormEvent) => {
    event.preventDefault()
    apply(addDay(plan, day, title.trim() || 'Workout'), 'Workout added')
    setTitle(title.trim() || 'Workout')
  }
  const name = dayNames[day - 1]

  return (
    <div className="editor" data-plate={workout?.plate ?? 'ink'}>
      <header className="head">
        <a href={`#/${date}`} aria-label="Back to the workout">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </a>
        <h1>{workout ? `Change ${name}` : `Add a ${name} workout`}</h1>
      </header>

      {!workout ? (
        <form onSubmit={add}>
          <p>It will come back every {name}.</p>
          <label className="name">Name<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Full body" maxLength={40} autoComplete="off" /></label>
          <button className="go">Add workout</button>
        </form>
      ) : (
        <>
          <p>
            {workout.versions > 1
              ? `You are changing the ${workout.focus?.toLowerCase() ?? 'first'} week, which comes every second ${name}. The other week stays as it is.`
              : `Your changes count for every ${name}.`}
          </p>
          <label className="name">Name<input value={title} maxLength={40} autoComplete="off" onChange={(e) => {
            setTitle(e.target.value)
            if (e.target.value.trim()) planStore.set(renameDay(plan, day, e.target.value.trim()))
          }} /></label>
          <ul className="rows">
            {workout.exercises.map((t, i) => (
              <li key={t.id}>
                <Row target={t} date={date} first={i === 0} last={i === workout.exercises.length - 1}
                  onChange={(patch) => planStore.set(changeTarget(plan, day, workout.turn, t.id, patch))}
                  onMove={(by) => planStore.set(moveExercise(plan, day, workout.turn, t.id, by))}
                  onRemove={() => apply(removeExercise(plan, day, workout.turn, t.id), `${exercise(t.id)!.name} removed`)} />
              </li>
            ))}
          </ul>
          <a className="go" href={`#/${date}/add`}>Add an exercise</a>
          <div className="more">
            <button className="link" onClick={() => apply(removeDay(plan, day), `${name} is a rest day now`)}>Make {name} a rest day</button>
          </div>
        </>
      )}
      {custom && (
        <div className="more">
          <button className="link" onClick={() => {
            apply(null, 'Starting plan is back')
            setTitle(workoutOn(defaultPlan, date)?.title ?? '')
          }}>Go back to the starting plan</button>
        </div>
      )}
      {undo && (
        <div className="toast" role="status">
          {undo.text}
          <button onClick={() => {
            planStore.set(undo.plan)
            setTitle(undo.title)
            setUndo(null)
          }}>Undo</button>
        </div>
      )}
    </div>
  )
}

interface RowProps {
  target: Target
  date: string
  first: boolean
  last: boolean
  onChange: (patch: Partial<Omit<Target, 'id'>>) => void
  onMove: (by: number) => void
  onRemove: () => void
}

function Row({ target: t, date, first, last, onChange, onMove, onRemove }: RowProps) {
  const e = exercise(t.id)!
  const step = t.unit === 'sec' ? 5 : 1
  const word = t.unit === 'reps' ? 'reps' : t.unit === 'sec' ? 'seconds' : 'minutes'
  return (
    <details>
      <summary>
        <img src={`./posters/${e.id}.webp`} alt="" width="56" height="56" loading="lazy" />
        <b>{e.name}</b>
        <span className="amount">{amount(t)}</span>
      </summary>
      <div className="adjust">
        <div className="units" role="group" aria-label="Count in">
          {units.map(([unit, label]) => <button key={unit} aria-pressed={t.unit === unit} onClick={() => t.unit !== unit && onChange({ unit, ...ranges[unit] })}>{label}</button>)}
        </div>
        <Counter label="Sets" value={t.sets} text={String(t.sets)} step={1} onChange={(sets) => onChange({ sets })} />
        <Counter label={`Fewest ${word}`} value={t.min} text={String(t.min)} step={step} onChange={(min) => onChange({ min })} />
        <Counter label={`Most ${word}`} value={t.max} text={String(t.max)} step={step} onChange={(max) => onChange({ max })} />
        <Counter label="Rest" value={t.rest} text={restText(t.rest).replace(' min', '')} step={15} onChange={(rest) => onChange({ rest })} />
        <div className="acts">
          <a href={`#/${date}/edit/${t.id}`}>Swap</a>
          <button disabled={first} onClick={() => onMove(-1)}>Move up</button>
          <button disabled={last} onClick={() => onMove(1)}>Move down</button>
          <button onClick={onRemove}>Remove</button>
        </div>
      </div>
    </details>
  )
}

function Counter({ label, value, text, step, onChange }: { label: string; value: number; text: string; step: number; onChange: (value: number) => void }) {
  return (
    <div className="counter">
      <span>{label}</span>
      <button aria-label={`${label}: less`} onClick={() => onChange(value - step)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
      <b>{text}</b>
      <button aria-label={`${label}: more`} onClick={() => onChange(value + step)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
      </button>
    </div>
  )
}
