import { type FormEvent, useEffect, useState } from 'react'
import type { Target } from '../plan/plan'
import { describeSets, type LiftSet, needsWeight, perDumbbell, type Session, sessions, setsOn, suggest } from '../lifts/lifts'
import { progress } from '../lifts/progress'
import { liftStore } from '../lifts/store'
import { dateOf, dayKey } from '../protein/protein'
import { Chart } from './Chart'

const number = (text: string) => Number(text.trim().replace(',', '.'))
const names: Record<string, [label: string, step: number]> = { reps: ['Reps', 1], sec: ['Seconds', 5], min: ['Minutes', 1] }

export function SetLog({ target, date }: { target: Target; date: string }) {
  const { id, unit } = target
  const log = liftStore.useValue()
  const failed = liftStore.useFailed()
  const today = dayKey()
  const done = setsOn(log, id, today)
  const start = suggest(log, id, today, target)
  const [weight, setWeight] = useState(start.weight ? String(start.weight) : '')
  const [reps, setReps] = useState(String(start.reps))
  const [removed, setRemoved] = useState<{ set: LiftSet; at: number } | null>(null)
  const [restUntil, setRestUntil] = useState(0)

  const cardio = unit === 'min'
  const optional = !needsWeight(id)
  const kg = cardio ? 0 : number(weight || '0')
  const count = number(reps)
  const valid = kg >= 0 && kg <= 600 && (kg > 0 || cardio || optional) && Number.isInteger(count) && count >= 1 && count <= 999
  const [label, step] = names[unit]
  const all = sessions(log, id)
  const past = all.filter((s) => s.day !== today)

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    liftStore.set({ sets: [...log.sets, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, day: dayKey(), exercise: id, weight: kg, reps: count }] })
    setRemoved(null)
    if (target.rest) setRestUntil(Date.now() + target.rest * 1000)
  }
  const remove = (set: LiftSet) => {
    setRemoved({ set, at: log.sets.indexOf(set) })
    liftStore.set({ sets: log.sets.filter((s) => s.id !== set.id) })
  }

  return (
    <section className="log">
      <h2>{done.length ? `Today, ${total(all[0], unit)}` : 'Log your sets'}</h2>
      {past[0] && <p>Last time: {describeSets(past[0].sets, unit)}</p>}

      {done.length > 0 && (
        <ol className="sets">
          {done.map((s, i) => (
            <li key={s.id}>
              <span>{cardio ? 'Cardio' : `Set ${i + 1}`}</span>
              <b>{one(s, unit)}</b>
              <Remove label={cardio ? 'Remove cardio' : `Remove set ${i + 1}`} onClick={() => remove(s)} />
            </li>
          ))}
        </ol>
      )}
      {removed && (
        <p className="undo" role="status">
          Set removed
          <button onClick={() => {
            const sets = [...liftStore.get().sets]
            sets.splice(removed.at, 0, removed.set)
            liftStore.set({ sets })
            setRemoved(null)
          }}>Undo</button>
        </p>
      )}

      <form onSubmit={save}>
        {!cardio && (
          <Stepper label={perDumbbell(id) ? 'Weight per dumbbell' : optional ? 'Added weight' : 'Weight'} unit="kg" value={weight} onChange={setWeight} step={2.5} least={0} less="Less weight" more="More weight" placeholder="0" />
        )}
        <Stepper label={label} value={reps} onChange={setReps} step={step} least={1} less={`Fewer ${label.toLowerCase()}`} more={`More ${label.toLowerCase()}`} />
        <button className="go" disabled={!valid}>{cardio ? 'Save cardio' : `Save set ${done.length + 1}`}</button>
      </form>
      {date !== today && <p className="which">Sets are saved under today, {day(today)}.</p>}
      {failed && <p className="warning" role="alert">This could not be saved on your phone. Turn off Private Browsing, or free up some space.</p>}
      {restUntil > 0 && <Rest key={restUntil} until={restUntil} onDone={() => setRestUntil(0)} />}

      {all.length > 0 && (
        <>
          <h2 className="history">History</h2>
          {all.length > 1 && <Chart id={id} unit={unit} {...progress(log, id)} />}
          <ul className="sessions">
            {all.map((s) => (
              <li key={s.day}>
                <details>
                  <summary>
                    <span><b>{day(s.day)}</b>{!cardio && <em>{total(s, unit)}</em>}</span>
                    <span>{describeSets(s.sets, unit)}</span>
                  </summary>
                  {s.volume > 0 && unit === 'reps' && <p>Total lifted: {Math.round(s.volume * (perDumbbell(id) ? 2 : 1)).toLocaleString('en')} kg</p>}
                  {s.day !== today && (
                    <ol className="sets">
                      {s.sets.map((x, i) => (
                        <li key={x.id}>
                          <span>Set {i + 1}</span>
                          <b>{one(x, unit)}</b>
                          <Remove label={`Remove set ${i + 1} of ${day(s.day)}`} onClick={() => remove(x)} />
                        </li>
                      ))}
                    </ol>
                  )}
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const total = (s: Session, unit: string) => (unit === 'min' ? `${s.reps} minutes` : `${plural(s.sets.length, 'set')}, ${unit === 'reps' ? plural(s.reps, 'rep') : `${s.reps} seconds`}`)
const one = (s: LiftSet, unit: string) => `${s.weight ? `${s.weight} kg × ` : ''}${s.reps}${unit === 'reps' && s.weight ? '' : ` ${unit}`}`
const day = (key: string) => {
  const date = dateOf(key)
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year })
}

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  )
}

interface StepperProps {
  label: string
  unit?: string
  value: string
  onChange: (value: string) => void
  step: number
  least: number
  less: string
  more: string
  placeholder?: string
}

function Stepper({ label, unit, value, onChange, step, least, less, more, placeholder }: StepperProps) {
  const move = (by: number) => {
    const now = number(value || '0')
    onChange(String(Math.max(least, Math.round(((Number.isFinite(now) ? now : 0) + by) * 100) / 100)))
  }
  return (
    <div className="stepper">
      <label>
        <span>{label}</span>
        <span className="field">
          <input value={value} onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()} inputMode="decimal" maxLength={6} autoComplete="off" placeholder={placeholder} aria-label={label} />
          {unit}
        </span>
      </label>
      <button type="button" aria-label={less} onClick={() => move(-step)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
      <button type="button" aria-label={more} onClick={() => move(step)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
      </button>
    </div>
  )
}

/** Counts from the clock, so it is still right after the phone was locked. */
function Rest({ until, onDone }: { until: number; onDone: () => void }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <p className="rest" data-over={left === 0}>
      <span role="timer">{left ? `Rest ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Rest over. Start your next set.'}</span>
      <button onClick={onDone}>{left ? 'Skip' : 'OK'}</button>
    </p>
  )
}
